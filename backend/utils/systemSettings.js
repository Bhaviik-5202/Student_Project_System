/**
 * System Settings Helper
 * Provides cached access to global MongoDB Setting documents and enforces
 * real operational rules (maintenance mode, upload size & format limits).
 */
const path = require('path');
const Setting = require('../models/setting.model');

const DEFAULT_SETTINGS = {
  academicYear: '2025-26',
  currentSemester: 'Semester 7',
  maintenanceMode: false,
  emailNotifications: true,
  fileUploadLimit: 25,
  allowedFileFormats: 'pdf, doc, docx, ppt, pptx, xls, xlsx, txt, zip, png, jpg, jpeg',
};

const CACHE_TTL_MS = 15000;
let cachedSettings = null;
let cacheLoadedAt = 0;

function invalidateSettingsCache() {
  cachedSettings = null;
  cacheLoadedAt = 0;
}

async function getSystemSettings() {
  const now = Date.now();
  if (cachedSettings && now - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedSettings;
  }

  try {
    const docs = await Setting.find().lean();
    const merged = { ...DEFAULT_SETTINGS };
    docs.forEach((doc) => {
      if (doc && doc.key && Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, doc.key)) {
        merged[doc.key] = doc.value;
      }
    });
    cachedSettings = merged;
    cacheLoadedAt = now;
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function getPublicSystemSettings() {
  const s = await getSystemSettings();
  return {
    academicYear: s.academicYear,
    currentSemester: s.currentSemester,
    maintenanceMode: Boolean(s.maintenanceMode),
    fileUploadLimit: Number(s.fileUploadLimit) || DEFAULT_SETTINGS.fileUploadLimit,
    allowedFileFormats: String(s.allowedFileFormats || DEFAULT_SETTINGS.allowedFileFormats),
  };
}

function parseAllowedExtensions(raw) {
  return String(raw || '')
    .split(',')
    .map((ext) => ext.trim().replace(/^\./, '').toLowerCase())
    .filter(Boolean);
}

/**
 * Validate uploaded req.file / req.files against admin-configured limits.
 * Returns null if valid, or an Error message string if rejected.
 */
async function validateUploadedFiles(req) {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) files.push(...req.files);
  if (files.length === 0) return null;

  const s = await getSystemSettings();
  const maxMb = Math.min(50, Math.max(1, Number(s.fileUploadLimit) || 25));
  const maxBytes = maxMb * 1024 * 1024;
  const allowedExts = parseAllowedExtensions(s.allowedFileFormats);

  for (const file of files) {
    if (Number(file.size) > maxBytes) {
      return `File "${file.originalname}" exceeds the configured ${maxMb} MB upload limit.`;
    }
    if (allowedExts.length > 0) {
      const ext = path.extname(file.originalname || '').replace(/^\./, '').toLowerCase();
      if (ext && !allowedExts.includes(ext)) {
        return `File format ".${ext}" is not permitted. Allowed: ${allowedExts.join(', ').toUpperCase()}`;
      }
    }
  }
  return null;
}

module.exports = {
  DEFAULT_SETTINGS,
  getSystemSettings,
  getPublicSystemSettings,
  invalidateSettingsCache,
  validateUploadedFiles,
  parseAllowedExtensions,
};
