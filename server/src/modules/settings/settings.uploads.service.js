import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uploadsDirectory = path.resolve(
  fileURLToPath(new URL("../../../uploads/", import.meta.url))
);
const mediaDirectory = path.resolve(
  fileURLToPath(new URL("../../../uploads/media/", import.meta.url))
);
const filesDirectory = path.resolve(
  fileURLToPath(new URL("../../../uploads/files/", import.meta.url))
);
const websiteSettingsFileExtensions = new Set([
  ".bmp", ".csv", ".doc", ".docx", ".gif", ".gz", ".gzip", ".jpeg", ".jpg",
  ".mov", ".mp3", ".mp4", ".mpc", ".mpeg", ".mpg", ".pdf", ".png", ".ppt",
  ".pptx", ".rar", ".swf", ".tar", ".tgz", ".tif", ".tiff", ".txt", ".vsd",
  ".wav", ".wma", ".wmv", ".xls", ".xlsx", ".zip",
]);

export function isSupportedWebsiteSettingsFileName(name) {
  return websiteSettingsFileExtensions.has(path.extname(String(name || "")).toLowerCase());
}

function isWithinDirectory(directory, target) {
  const relativePath = path.relative(directory, target);
  return relativePath !== "" &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath);
}

async function getUploadEntry(name, directory) {
  if (
    typeof name !== "string" ||
    !name ||
    name.startsWith(".") ||
    name === "." ||
    name === ".." ||
    path.basename(name) !== name
  ) {
    const error = new Error("Invalid upload entry.");
    error.statusCode = 400;
    throw error;
  }

  const root = await fs.realpath(directory);
  const target = path.resolve(root, name);
  if (path.dirname(target) !== root) {
    const error = new Error("Invalid upload entry.");
    error.statusCode = 400;
    throw error;
  }

  const entry = await fs.lstat(target);
  if (entry.isSymbolicLink()) {
    const error = new Error("Symbolic links cannot be cleared.");
    error.statusCode = 400;
    throw error;
  }
  const realTarget = await fs.realpath(target);
  if (!isWithinDirectory(root, realTarget)) {
    const error = new Error("Upload entry is outside the managed directory.");
    error.statusCode = 400;
    throw error;
  }

  return { target, entry };
}

async function clearDirectoryContents(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      await clearDirectoryContents(target);
    } else {
      await fs.unlink(target);
    }
  }
}

export async function listUploadEntries(directory = uploadsDirectory) {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return entries
    .filter((entry) => !entry.name.startsWith(".") && !entry.isSymbolicLink())
    .map((entry) => ({
      name: entry.name,
      type: entry.isDirectory() ? "directory" : "file",
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function clearUploadEntry(name, directory = uploadsDirectory) {
  const { target, entry } = await getUploadEntry(name, directory);
  if (entry.isDirectory()) {
    await clearDirectoryContents(target);
  } else {
    await fs.unlink(target);
  }
  return name;
}

export async function listWebsiteSettingsImages(directory = mediaDirectory) {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(?:bmp|jpe?g|png|gif|webp)$/i.test(entry.name)
    )
    .map((entry) => ({
      name: entry.name,
      url: `/uploads/media/${encodeURIComponent(entry.name)}`,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function recordWebsiteSettingsImageUpload(file) {
  if (!file?.path || !file.filename || path.basename(file.filename) !== file.filename) {
    const error = new Error("Invalid Website Settings image upload.");
    error.statusCode = 400;
    throw error;
  }

  const fileHandle = await fs.open(file.path, "r");
  const header = Buffer.alloc(12);
  try {
    await fileHandle.read(header, 0, header.length, 0);
  } finally {
    await fileHandle.close();
  }

  const isPng = header.subarray(0, 8).equals(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  );
  const isJpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const isGif = header.toString("ascii", 0, 3) === "GIF";
  const isWebp =
    header.toString("ascii", 0, 4) === "RIFF" &&
    header.toString("ascii", 8, 12) === "WEBP";
  const isBmp = header.toString("ascii", 0, 2) === "BM";
  const extension = path.extname(file.filename).toLowerCase();
  const extensionMatches =
    ((extension === ".jpg" || extension === ".jpeg") && isJpeg) ||
    (extension === ".png" && isPng) ||
    (extension === ".gif" && isGif) ||
    (extension === ".webp" && isWebp) ||
    (extension === ".bmp" && isBmp);

  if (!extensionMatches) {
    await fs.unlink(file.path);
    const error = new Error("Only valid BMP, JPEG, PNG, GIF, or WebP images can be uploaded.");
    error.statusCode = 415;
    throw error;
  }

  return `/uploads/media/${encodeURIComponent(file.filename)}`;
}

export async function listWebsiteSettingsFiles(directory = filesDirectory) {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        isSupportedWebsiteSettingsFileName(entry.name)
    )
    .map((entry) => ({
      name: entry.name,
      url: `/uploads/files/${encodeURIComponent(entry.name)}`,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function recordWebsiteSettingsFileUpload(file) {
  if (!file?.path || !file.filename || path.basename(file.filename) !== file.filename) {
    const error = new Error("Invalid Website Settings file upload.");
    error.statusCode = 400;
    throw error;
  }

  const stats = await fs.stat(file.path);
  if (!isSupportedWebsiteSettingsFileName(file.filename) || !stats.isFile() || stats.size === 0) {
    await fs.unlink(file.path);
    const error = new Error("This file type is not supported by Website Settings.");
    error.statusCode = 415;
    throw error;
  }

  return `/uploads/files/${encodeURIComponent(file.filename)}`;
}
