import express from "express";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import { getManageModuleDefinition } from "./manageModule.service.js";
import {
  createManageModuleRecordController,
  getManageModuleOptionsController,
  getManageModuleRecordController,
  listManageModuleRecordsController,
  permanentlyDeleteManageModuleRecordController,
  restoreManageModuleRecordController,
  softDeleteManageModuleRecordController,
  updateManageModuleOrderController,
  updateManageModuleRecordController,
} from "./manageModule.controller.js";

const router = express.Router();
const uploadRoot = fileURLToPath(new URL("../../../uploads/", import.meta.url));

function getFieldUploadConfig(definition, fieldName) {
  return definition.uploads?.[fieldName] ||
    (fieldName === "attachment" ? definition.upload : null);
}

function getAllowedExtensions(uploadConfig, mimeType) {
  const configured = uploadConfig?.mimeExtensions?.[mimeType];
  if (Array.isArray(configured)) return configured;
  return configured ? [configured] : [];
}

async function removeRejectedUploads(req) {
  const files = [req.file, ...Object.values(req.files || {}).flat()]
    .filter((file) => file?.path);
  await Promise.all(files.map((file) =>
    fs.promises.unlink(file.path).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    })
  ));
}

function requireModuleAccess(req, res, next) {
  try {
    const definition = getManageModuleDefinition(req.params.moduleKey);
    if (definition.readOnly === true && req.method !== "GET") {
      return res.status(403).json({
        success: false,
        message: "This module is read-only.",
      });
    }
    const roleId = Number(req.activePrivilege?.role_id || 0);
    const menuIds = req.activePrivilege?.menu_ids || [];
    const hasMenu = menuIds.some((id) => Number(id) === definition.menuId);
    if (roleId !== 1 && !hasMenu) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this module.",
      });
    }
    return next();
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to verify module access.",
    });
  }
}

export function uploadAttachment(req, res, next) {
  let definition;
  try {
    definition = getManageModuleDefinition(req.params.moduleKey);
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unknown Manage Modules submodule.",
    });
  }

  const uploadConfigs = definition.uploads
    ? Object.entries(definition.uploads)
    : definition.upload
      ? [["attachment", definition.upload]]
      : [];
  if (!uploadConfigs.length) {
    const parseFields = multer({
      limits: { fields: 100, fieldSize: 8 * 1024 * 1024 },
    }).none();
    return parseFields(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message || "Unable to parse the module form.",
        });
      }
      return next();
    });
  }

  const maxBytes = Math.max(...uploadConfigs.map(([, config]) => config.maxBytes));
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_request, file, callback) => {
        const uploadConfig = getFieldUploadConfig(definition, file.fieldname);
        if (!uploadConfig) {
          callback(new Error("This upload field is not allowed for the selected module."));
          return;
        }
        const destination = path.resolve(uploadRoot, uploadConfig.directory);
        fs.mkdir(destination, { recursive: true }, (error) => callback(error, destination));
      },
      filename: (_request, file, callback) => {
        const uploadConfig = getFieldUploadConfig(definition, file.fieldname);
        const extension = path.extname(file.originalname).toLowerCase();
        if (!getAllowedExtensions(uploadConfig, file.mimetype).includes(extension)) {
          callback(new Error("This file type is not allowed for the selected module."));
          return;
        }
        callback(null, `${randomUUID()}${extension}`);
      },
    }),
    limits: { fileSize: maxBytes, files: uploadConfigs.length },
    fileFilter: (_request, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      const uploadConfig = getFieldUploadConfig(definition, file.fieldname);
      if (!getAllowedExtensions(uploadConfig, file.mimetype).includes(extension)) {
        callback(new Error("This file type is not allowed for the selected module."));
        return;
      }
      callback(null, true);
    },
  });
  const uploadFields = uploadConfigs.map(([name]) => ({ name, maxCount: 1 }));
  const uploadMiddleware = definition.uploads
    ? upload.fields(uploadFields)
    : upload.single("attachment");

  uploadMiddleware(req, res, (error) => {
    if (error) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return removeRejectedUploads(req).then(() =>
        res.status(status).json({
          success: false,
          message: error.message || "Unable to upload this file.",
        })
      ).catch(next);
    }

    const uploadedFiles = Object.values(req.files || {}).flat();
    const oversizedFile = uploadedFiles.find((file) => {
      const config = getFieldUploadConfig(definition, file.fieldname);
      return config && file.size > config.maxBytes;
    });
    if (!oversizedFile) return next();

    removeRejectedUploads(req).then(() => {
      res.status(413).json({
        success: false,
        message: `${oversizedFile.fieldname} exceeds the allowed file size.`,
      });
    }).catch(next);
  });
}

router.use(authMiddleware, activePrivilegeMiddleware);
router.use("/:moduleKey", requireModuleAccess);

router.get("/:moduleKey/options", getManageModuleOptionsController);
router.get("/:moduleKey", listManageModuleRecordsController);
router.get("/:moduleKey/:id", getManageModuleRecordController);
router.post("/:moduleKey", uploadAttachment, createManageModuleRecordController);
router.put("/:moduleKey/:id", uploadAttachment, updateManageModuleRecordController);
router.put("/:moduleKey/:id/order", updateManageModuleOrderController);
router.delete("/:moduleKey/:id", softDeleteManageModuleRecordController);
router.post("/:moduleKey/:id/restore", restoreManageModuleRecordController);
router.delete(
  "/:moduleKey/:id/permanent",
  permanentlyDeleteManageModuleRecordController
);

export default router;
