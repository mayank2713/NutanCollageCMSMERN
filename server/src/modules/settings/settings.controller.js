import {
  createWebsiteSettings,
  getWebsiteSettings,
  listWebsiteSettings,
  updateWebsiteSettings,
} from "./settings.service.js";
import {
  clearUploadEntry,
  listWebsiteSettingsFiles,
  listWebsiteSettingsImages,
  listUploadEntries,
  recordWebsiteSettingsFileUpload,
  recordWebsiteSettingsImageUpload,
} from "./settings.uploads.service.js";

export async function listWebsiteSettingsFilesController(req, res) {
  try {
    const files = await listWebsiteSettingsFiles();
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const data = files.map((file) => ({
      ...file,
      url: new URL(file.url, `${publicApiUrl}/`).toString(),
    }));
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to load Website Settings files.",
    });
  }
}

export async function uploadWebsiteSettingsFileController(req, res) {
  const callback = Number.parseInt(req.query.CKEditorFuncNum, 10);
  if (!Number.isSafeInteger(callback) || callback < 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid editor upload callback.",
    });
  }
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Select a file to upload.",
    });
  }

  try {
    const filePath = await recordWebsiteSettingsFileUpload(req.file);
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const requestOrigin = req.get("origin") || process.env.CLIENT_URL;
    const clientOrigin = new URL(requestOrigin).origin;
    const fileUrl = new URL(filePath, `${publicApiUrl}/`).toString();
    return res
      .type("html")
      .send(
        `<!doctype html><script>window.top.postMessage({type:"cms-website-settings-file-upload",callback:${callback},url:${JSON.stringify(fileUrl)}},${JSON.stringify(clientOrigin)});</script>`
      );
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to upload this file.",
    });
  }
}

export async function listWebsiteSettingsImagesController(req, res) {
  try {
    const images = await listWebsiteSettingsImages();
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const data = images.map((image) => ({
      ...image,
      url: new URL(image.url, `${publicApiUrl}/`).toString(),
    }));
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to load Website Settings images.",
    });
  }
}

export async function uploadWebsiteSettingsImageController(req, res) {
  const callback = Number.parseInt(req.query.CKEditorFuncNum, 10);
  if (!Number.isSafeInteger(callback) || callback < 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid editor upload callback.",
    });
  }
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Select an image to upload.",
    });
  }

  try {
    const imagePath = await recordWebsiteSettingsImageUpload(req.file);
    const publicApiUrl = process.env.PUBLIC_API_URL
      ? process.env.PUBLIC_API_URL.replace(/\/+$/, "")
      : `${req.protocol}://${req.get("host")}`;
    const requestOrigin = req.get("origin") || process.env.CLIENT_URL;
    const clientOrigin = new URL(requestOrigin).origin;
    const imageUrl = new URL(imagePath, `${publicApiUrl}/`).toString();
    return res
      .type("html")
      .send(
        `<!doctype html><script>window.top.postMessage({type:"cms-website-settings-image-upload",callback:${callback},url:${JSON.stringify(imageUrl)}},${JSON.stringify(clientOrigin)});</script>`
      );
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to upload this image.",
    });
  }
}

export async function listWebsiteSettingsUploadsController(_req, res) {
  try {
    const uploads = await listUploadEntries();
    return res.json({ success: true, data: uploads });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to list uploaded files.",
    });
  }
}

export async function clearWebsiteSettingsUploadController(req, res) {
  if (req.body?.confirm !== true) {
    return res.status(400).json({
      success: false,
      message: "Confirm the upload deletion before continuing.",
    });
  }

  try {
    const name = await clearUploadEntry(req.params.name);
    return res.json({
      success: true,
      data: { name },
      message: "Upload data cleared successfully.",
    });
  } catch (error) {
    return res.status(error.statusCode || (error.code === "ENOENT" ? 404 : 500)).json({
      success: false,
      message: error.message || "Unable to clear upload data.",
    });
  }
}

export async function listWebsiteSettingsController(_req, res) {
  try {
    const records = await listWebsiteSettings();
    return res.json({ success: true, data: records });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to load Website Settings.",
    });
  }
}

export async function getWebsiteSettingsController(req, res) {
  try {
    const settings = await getWebsiteSettings(req.params.id || 1);
    return res.json({ success: true, data: settings });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to load Website Settings.",
    });
  }
}

export async function createWebsiteSettingsController(req, res) {
  try {
    const settings = await createWebsiteSettings(
      req.body,
      { adminId: req.user.admin_id }
    );
    return res.status(201).json({
      success: true,
      data: settings,
      message: "Data successfully submitted.",
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Unable to add Website Settings.",
    });
  }
}

export async function updateWebsiteSettingsController(req, res) {
  try {
    const settings = await updateWebsiteSettings(
      req.params.id || 1,
      req.body,
      {
        logo: req.files?.logo?.[0],
        favicon: req.files?.favicon?.[0],
        admin_logo: req.files?.admin_logo?.[0],
      },
      { adminId: req.user.admin_id }
    );
    return res.json({
      success: true,
      data: settings,
      message: "Data successfully submitted.",
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Unable to update website settings.",
    });
  }
}
