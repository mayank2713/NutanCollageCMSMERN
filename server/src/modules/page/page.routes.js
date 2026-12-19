import express from "express";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  createPageController,
  deletePageController,
  getDefaultPublicPageController,
  getPageController,
  imageUploadController,
  listPagesController,
  listPageImagesController,
  searchPublicPagesController,
  setDefaultPageController,
  updatePageController,
} from "./page.controller.js";

const router = express.Router();
const uploadDirectory = fileURLToPath(
  new URL("../../../uploads/pages/", import.meta.url)
);
const allowedTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/gif", ".gif"],
  ["image/webp", ".webp"],
]);

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extension = allowedTypes.get(file.mimetype);
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(new Error("Only PNG, JPEG, GIF, or WebP images can be uploaded."));
      return;
    }
    callback(null, true);
  },
});

router.get("/public/default", getDefaultPublicPageController);
router.get("/public/search", searchPublicPagesController);

router.use(authMiddleware, activePrivilegeMiddleware);

router.get("/", listPagesController);
router.get("/uploads", listPageImagesController);
router.post(
  "/uploads",
  (req, res, next) => {
    upload.single("upload")(req, res, (error) => {
      if (!error) return next();
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({
        success: false,
        message: error.message || "Unable to upload this image.",
      });
    });
  },
  imageUploadController
);
router.get("/:id", getPageController);
router.post("/", createPageController);
router.patch("/:id/default", setDefaultPageController);
router.put("/:id", updatePageController);
router.delete("/:id", deletePageController);

export default router;
