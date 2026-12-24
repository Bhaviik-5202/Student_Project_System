const Setting = require('../models/setting.model');
const sendResponse = require('../utils/response');
const {
  DEFAULT_SETTINGS,
  getPublicSystemSettings,
  invalidateSettingsCache,
} = require('../utils/systemSettings');

const ALLOWED_KEYS = new Set(Object.keys(DEFAULT_SETTINGS));

/**
 * Setting Controller
 * Manages system-wide configurations, branding, and application settings.
 */

/**
 * Fetch all settings
 * @route   GET /api/settings
 * @desc    Retrieve all system-wide configuration parameters
 * @access  Admin
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.getAllSettings = async (req, res) => {
  try {
    const settings = await Setting.find({ key: { $in: Array.from(ALLOWED_KEYS) } });
    sendResponse(
      res,
      {
        success: true,
        message: 'Settings fetched successfully',
        data: settings,
        error: null,
      },
      200
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch settings',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Fetch safe public operational settings (term, maintenance, upload limits)
 * @route   GET /api/v1/settings/public
 * @access  Public
 */
exports.getPublicSettings = async (req, res) => {
  try {
    const data = await getPublicSystemSettings();
    sendResponse(
      res,
      {
        success: true,
        message: 'Public settings fetched successfully',
        data,
        error: null,
      },
      200
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch public settings',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Get setting by ID
 * @route   GET /api/settings/:id
 * @desc    Retrieve detailed information for a specific setting instance
 * @access  Authenticated
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.getSettingById = async (req, res) => {
  try {
    const setting = await Setting.findById(req.params.id);
    sendResponse(
      res,
      {
        success: !!setting,
        message: setting ? 'Setting found' : 'Setting not found',
        data: setting,
        error: setting ? null : 'Invalid ID',
      },
      setting ? 200 : 404
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch setting',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Create a new setting
 * @route   POST /api/settings
 * @desc    Define a new system configuration key and value
 * @access  Admin
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.createSetting = async (req, res) => {
  try {
    const setting = await Setting.create(req.body);
    invalidateSettingsCache();
    sendResponse(
      res,
      {
        success: true,
        message: 'Setting created successfully',
        data: setting,
        error: null,
      },
      201
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to create setting',
        data: null,
        error: error.message,
      },
      400
    );
  }
};

/**
 * Retrieve a specific setting by its unique key
 * @route GET /settings/key/:key
 * @access Authenticated
 */
exports.getSettingByKey = async (req, res) => {
  try {
    const setting = await Setting.findOne({ key: req.params.key });
    sendResponse(
      res,
      {
        success: !!setting,
        message: setting ? 'Setting found' : 'Setting not found',
        data: setting,
        error: setting ? null : 'Invalid key',
      },
      setting ? 200 : 404
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch setting',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Update a setting
 * @route   PUT /api/settings/:id
 * @desc    Modify the value or category of an existing system setting
 * @access  Admin
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.updateSetting = async (req, res) => {
  try {
    const { key, value, description, category } = req.body;
    const setting = await Setting.findByIdAndUpdate(
      req.params.id,
      { key, value, description, category },
      { returnDocument: 'after', runValidators: true }
    );
    invalidateSettingsCache();

    sendResponse(
      res,
      {
        success: !!setting,
        message: setting ? 'Setting updated successfully' : 'Setting not found',
        data: setting,
        error: setting ? null : 'Invalid ID',
      },
      setting ? 200 : 404
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to update setting',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Bulk update system settings
 * @route PUT /settings
 * @access Admin
 */
exports.bulkUpdateSettings = async (req, res) => {
  try {
    const rawPayload =
      req.body &&
      typeof req.body.settings === 'object' &&
      req.body.settings !== null &&
      !Array.isArray(req.body.settings)
        ? req.body.settings
        : req.body || {};

    const sanitized = {};
    for (const [key, rawValue] of Object.entries(rawPayload)) {
      if (!ALLOWED_KEYS.has(key) || rawValue === undefined) continue;
      if (key === 'fileUploadLimit') {
        const mb = Number(rawValue);
        if (!Number.isFinite(mb) || mb < 1 || mb > 50) {
          return sendResponse(
            res,
            {
              success: false,
              message: 'Max upload size must be between 1 and 50 MB.',
              data: null,
            },
            400
          );
        }
        sanitized[key] = Math.round(mb);
      } else if (key === 'maintenanceMode' || key === 'emailNotifications') {
        sanitized[key] = Boolean(rawValue);
      } else {
        sanitized[key] = String(rawValue).trim();
      }
    }

    const updatePromises = Object.entries(sanitized).map(([key, value]) =>
      Setting.findOneAndUpdate(
        { key },
        { value },
        { upsert: true, returnDocument: 'after', runValidators: true }
      )
    );

    await Promise.all(updatePromises);
    invalidateSettingsCache();

    sendResponse(
      res,
      {
        success: true,
        message: 'System settings saved successfully',
        data: sanitized,
        error: null,
      },
      200
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to update settings',
        data: null,
        error: error.message,
      },
      500
    );
  }
};

/**
 * Reset all system settings to their factory defaults
 * @route POST /settings/reset
 * @access Admin
 */
exports.resetSettings = async (req, res) => {
  try {
    // Implement logical reset (e.g., clear table or apply defaults)
    // For now, returning success as placeholder
    sendResponse(
      res,
      {
        success: true,
        message: 'Settings reset to defaults',
        data: null,
        error: null,
      },
      200
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to reset settings',
        data: null,
        error: error.message,
      },
      500
    );
  }
};
/**
 * Delete a setting
 * @route   DELETE /api/settings/:id
 * @desc    Permanently remove a system configuration record
 * @access  Admin
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.deleteSetting = async (req, res) => {
  try {
    const setting = await Setting.findByIdAndDelete(req.params.id);
    invalidateSettingsCache();
    sendResponse(
      res,
      {
        success: !!setting,
        message: setting ? 'Setting deleted' : 'Setting not found',
        data: null,
        error: setting ? null : 'Invalid ID',
      },
      setting ? 200 : 404
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to delete setting',
        data: null,
        error: error.message,
      },
      500
    );
  }
};
