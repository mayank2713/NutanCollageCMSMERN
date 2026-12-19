
import express from "express";
import rateLimit from "express-rate-limit";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import { consumeCaptcha } from "../auth/captcha.controller.js";

import {
  getFrontMenus,
  getFrontMenuOptionsController,
  getFrontMenuController,
  createFrontMenuController,
  updateFrontMenuController,
  saveFrontMenuHierarchyController,
  deleteFrontMenuController,
} from "./frontMenu.controller.js";

const router = express.Router();
const feedbackSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many feedback submissions. Please try again later.",
  },
});

async function getPublicModuleController(req, res) {
  try {
    const { getPublicModule } = await import("./frontMenu.service.js");
    const module = await getPublicModule(req.params.slug ?? req.query.slug);
    return res.json({ success: true, data: module });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Public module not found.",
    });
  }
}

router.get("/public/module", getPublicModuleController);
router.get("/public/module/:slug", getPublicModuleController);

router.get("/public/record/:moduleKey/:id", async (req, res) => {
  try {
    const { getPublicModuleRecord } = await import("./frontMenu.service.js");
    const record = await getPublicModuleRecord(req.params.moduleKey, req.params.id);
    return res.json({ success: true, data: record });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Public record not found.",
    });
  }
});

router.get("/public/site", async (req, res) => {
  try {
    const { getPublicSiteData } = await import("./frontMenu.service.js");
    const data = await getPublicSiteData();
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Unable to load public website data.",
    });
  }
});

router.get("/public/page/:slug", async (req, res) => {
  try {
    const { getPublicPage } = await import("./frontMenu.service.js");
    const page = await getPublicPage(req.params.slug);
    return res.json({ success: true, data: page });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Page not found.",
    });
  }
});

router.get("/public/service/:id", async (req, res) => {
  try {
    const { getPublicService } = await import("./frontMenu.service.js");
    const service = await getPublicService(req.params.id);
    return res.json({ success: true, data: service });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Service not found.",
    });
  }
});

router.get("/public/event/:id", async (req, res) => {
  try {
    const { getPublicEvent } = await import("./frontMenu.service.js");
    const event = await getPublicEvent(req.params.id);
    return res.json({ success: true, data: event });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Event not found.",
    });
  }
});

router.get("/public/resolve", async (req, res) => {
  try {
    const { resolvePublicRoute } = await import("./frontMenu.service.js");
    const route = await resolvePublicRoute(req.query.path);
    return res.json({ success: true, data: route });
  } catch (error) {
    return res.status(error.statusCode || 404).json({
      success: false,
      message: error.message || "Public page not found.",
    });
  }
});

router.post("/public/feedback", feedbackSubmissionLimiter, async (req, res) => {
  try {
    const captchaValid = await consumeCaptcha(req, req.body?.captcha);
    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please try again.",
      });
    }
    const { createPublicFeedback } = await import("./frontMenu.service.js");
    const record = await createPublicFeedback(req.body);
    return res.status(201).json({
      success: true,
      data: record,
      message: "Feedback submitted successfully.",
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Unable to submit feedback.",
    });
  }
});

router.get("/public/:location", async (req, res, next) => {
  try {
    const { getPublicFrontMenus } = await import("./frontMenu.service.js");
    const menus = await getPublicFrontMenus(req.params.location);
    return res.json({ success: true, data: menus });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Unable to load public menu.",
    });
  }
});

router.use(authMiddleware);
router.use(activePrivilegeMiddleware);

router.get("/options", getFrontMenuOptionsController);
router.get("/", getFrontMenus);
router.get("/:id", getFrontMenuController);
router.post("/", createFrontMenuController);
router.put("/hierarchy", saveFrontMenuHierarchyController);
router.put("/:id", updateFrontMenuController);
router.delete("/:id", deleteFrontMenuController);

export default router;
