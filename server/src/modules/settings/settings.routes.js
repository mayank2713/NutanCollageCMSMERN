import express from "express";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  clearWebsiteSettingsUploadController,
  createWebsiteSettingsController,
  getWebsiteSettingsController,
  listWebsiteSettingsFilesController,
  listWebsiteSettingsImagesController,
  listWebsiteSettingsController,
  listWebsiteSettingsUploadsController,
  uploadWebsiteSettingsFileController,
  uploadWebsiteSettingsImageController,
  updateWebsiteSettingsController,
} from "./settings.controller.js";
import { isSupportedWebsiteSettingsFileName } from "./settings.uploads.service.js";

const router = express.Router();
const uploadDirectory = fileURLToPath(new URL("../../../uploads/logo/", import.meta.url));
const editorImageDirectory = fileURLToPath(
  new URL("../../../uploads/media/", import.meta.url)
);
const editorFileDirectory = fileURLToPath(
  new URL("../../../uploads/files/", import.meta.url)
);

export function requireSettingsAccess(req, res, next) {
  const roleId = Number(req.activePrivilege?.role_id || 0);
  const menuIds = req.activePrivilege?.menu_ids || [];
  if (roleId !== 1 && !menuIds.some((id) => Number(id) === 3)) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to access Website Settings.",
    });
  }
  return next();
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(uploadDirectory, { recursive: true }, (error) =>
        callback(error, uploadDirectory)
      );
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      if (![".jpg", ".jpeg", ".png", ".svg", ".ico", ".webp", ".pdf"].includes(extension)) {
        const error = new Error("Logo and favicon must be supported image or PDF files.");
        error.statusCode = 415;
        callback(error);
        return;
      }
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024, files: 2 },
});

export function respondToWebsiteSettingsUploadError(error, res, next) {
  if (!error) return next();

  const isMulterError = error instanceof multer.MulterError;
  const isMalformedMultipart =
    /^(?:Multipart:|Unexpected end of form)/.test(error.message || "");
  const statusCode =
    error.statusCode ||
    (error.code === "LIMIT_FILE_SIZE"
      ? 413
      : isMulterError || isMalformedMultipart
        ? 400
        : 500);
  if (statusCode >= 500) {
    console.error("Website Settings upload failed:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Unable to process the Website Settings upload."
        : error.message || "Unable to upload the selected logo or favicon.",
  });
}

const receiveWebsiteSettingsUploads = (req, res, next) => {
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "favicon", maxCount: 1 },
    { name: "admin_logo", maxCount: 1 },
  ])(req, res, (error) =>
    respondToWebsiteSettingsUploadError(error, res, next)
  );
};

export function requireRequestedWebsiteSettingsUploads(req, res, next) {
  for (const [field, label] of [["logo", "header logo"], ["favicon", "footer logo"]]) {
    const requested =
      req.body?.[`${field}_upload_requested`] === "true" ||
      req.body?.[field] !== undefined;
    if (requested && !req.files?.[field]?.[0]) {
      return res.status(400).json({
        success: false,
        message: `The selected ${label} was not received. Please select it again and retry.`,
      });
    }
  }
  return next();
}

const editorImageExtensions = new Map([
  ["image/bmp", ".bmp"],
  ["image/gif", ".gif"],
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);
const editorImageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(editorImageDirectory, { recursive: true }, (error) =>
        callback(error, editorImageDirectory)
      );
    },
    filename: (_req, file, callback) => {
      const extension = editorImageExtensions.get(file.mimetype);
      if (!extension) {
        const error = new Error("Upload a supported image file.");
        error.statusCode = 415;
        callback(error);
        return;
      }
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: { files: 1 },
});
const receiveEditorImage = (req, res, next) => {
  editorImageUpload.single("upload")(req, res, (error) => {
    if (error) {
      return res.status(
        error.statusCode || (error.code === "LIMIT_FILE_SIZE" ? 413 : 400)
      ).json({
        success: false,
        message: error.message || "Unable to upload this image.",
      });
    }
    return next();
  });
};
const editorFileUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(editorFileDirectory, { recursive: true }, (error) =>
        callback(error, editorFileDirectory)
      );
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      if (!isSupportedWebsiteSettingsFileName(file.originalname)) {
        const error = new Error("This file type is not supported by Website Settings.");
        error.statusCode = 415;
        callback(error);
        return;
      }
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: { files: 1 },
});
const receiveEditorFile = (req, res, next) => {
  editorFileUpload.single("upload")(req, res, (error) => {
    if (error) {
      return res.status(
        error.statusCode || (error.code === "LIMIT_FILE_SIZE" ? 413 : 400)
      ).json({
        success: false,
        message: error.message || "Unable to upload this file.",
      });
    }
    return next();
  });
};

router.use(authMiddleware, activePrivilegeMiddleware, requireSettingsAccess);
router.get("/records", listWebsiteSettingsController);
router.get("/editor-files", listWebsiteSettingsFilesController);
router.post(
  "/editor-files",
  receiveEditorFile,
  uploadWebsiteSettingsFileController
);
router.get("/editor-images", listWebsiteSettingsImagesController);
router.post(
  "/editor-images",
  receiveEditorImage,
  uploadWebsiteSettingsImageController
);
router.get("/uploads", listWebsiteSettingsUploadsController);
router.delete("/uploads/:name", clearWebsiteSettingsUploadController);
router.get("/", getWebsiteSettingsController);
router.get("/:id", getWebsiteSettingsController);
router.post("/", createWebsiteSettingsController);
router.put(
  "/:id",
  receiveWebsiteSettingsUploads,
  requireRequestedWebsiteSettingsUploads,
  updateWebsiteSettingsController
);
router.put(
  "/",
  receiveWebsiteSettingsUploads,
  requireRequestedWebsiteSettingsUploads,
  updateWebsiteSettingsController
);

export default router;
