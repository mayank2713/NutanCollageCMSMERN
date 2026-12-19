import {
  createPage,
  getDefaultPublicPage,
  getPageById,
  listPageImages,
  listPages,
  recordPageImageUpload,
  searchPublicPages,
  setDefaultPage,
  softDeletePage,
  updatePage,
} from "./page.service.js";
import { ROLE_IDS } from "../role/rolePolicy.js";

function currentAdminId(req) {
  return Number(req.user?.admin_id ?? req.user?.adminId ?? 0);
}

function pageAuthorizationRole(req) {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id ?? 0
  );

  return primaryRoleId === ROLE_IDS.SUPER_ADMIN
    ? primaryRoleId
    : Number(req.activePrivilege?.role_id ?? 0);
}

function sendError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Unable to complete the Page request.",
  });
}

export async function listPagesController(req, res) {
  try {
    const result = await listPages(req.query);
    return res.json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getPageController(req, res) {
  try {
    const page = await getPageById(
      req.params.id,
      pageAuthorizationRole(req)
    );
    return res.json({ success: true, data: page });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createPageController(req, res) {
  try {
    const page = await createPage(req.body, currentAdminId(req));
    return res.status(201).json({
      success: true,
      message: "Page successfully submitted.",
      data: page,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updatePageController(req, res) {
  try {
    const page = await updatePage(
      req.params.id,
      req.body,
      currentAdminId(req),
      pageAuthorizationRole(req)
    );
    return res.json({
      success: true,
      message: "Page successfully updated.",
      data: page,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function setDefaultPageController(req, res) {
  try {
    const page = await setDefaultPage(req.params.id);
    return res.json({
      success: true,
      message: "Default page successfully updated.",
      data: page,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deletePageController(req, res) {
  try {
    const page = await softDeletePage(req.params.id);
    return res.json({
      success: true,
      message: "Page successfully deleted.",
      data: page,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getDefaultPublicPageController(req, res) {
  try {
    const page = await getDefaultPublicPage();
    return res.json({ success: true, data: page });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function searchPublicPagesController(req, res) {
  try {
    const result = await searchPublicPages(req.query);
    return res.json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function imageUploadController(req, res) {
  const callback = Number.parseInt(req.query.CKEditorFuncNum, 10);
  if (!Number.isSafeInteger(callback) || callback < 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid editor upload callback.",
    });
  }
  try {
    const imagePath = await recordPageImageUpload(req.file);
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const requestOrigin = req.get("origin") || process.env.CLIENT_URL;
    const clientOrigin = new URL(requestOrigin).origin;
    const imageUrl = new URL(imagePath, `${publicApiUrl}/`).toString();
    return res
      .type("html")
      .send(
        `<!doctype html><script>window.top.postMessage({type:"cms-page-image-upload",callback:${callback},url:${JSON.stringify(imageUrl)}},${JSON.stringify(clientOrigin)});</script>`
      );
  } catch (error) {
    return sendError(res, error);
  }
}

export async function listPageImagesController(req, res) {
  try {
    const images = await listPageImages();
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const data = images.map((image) => ({
      ...image,
      url: new URL(image.url, `${publicApiUrl}/`).toString(),
    }));
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
}
