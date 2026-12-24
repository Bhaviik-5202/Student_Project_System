const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const sendResponse = require('../utils/response');
const { getSystemSettings } = require('../utils/systemSettings');

module.exports = async function (req, res, next) {
  try {
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }

    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query && req.query.token) {
      let rawToken = String(req.query.token).trim();
      try {
        rawToken = decodeURIComponent(rawToken);
      } catch (e) {
        // Fallback
      }
      rawToken = rawToken.replace(/^"|"$/g, '').trim();
      if (rawToken.startsWith('Bearer ')) {
        rawToken = rawToken.replace('Bearer ', '').trim();
      }
      token = rawToken.replace(/ /g, '+');
    }

    if (!token) {
      return sendResponse(
        res,
        {
          success: false,
          message: 'No token provided',
          data: null,
          error: 'Authorization header or query token missing',
        },
        401
      );
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Ensure the user still exists and the session has not been invalidated
    const activeUser = await User.findById(decoded.id)
      .select('_id role email name status tokenVersion')
      .lean();

    if (!activeUser || activeUser.status === 'inactive') {
      return sendResponse(
        res,
        {
          success: false,
          message: 'Account no longer exists or session is inactive',
          data: null,
          error: 'Unauthorized',
        },
        401
      );
    }

    const tokenVersion = decoded.tokenVersion ?? 0;
    const currentVersion = activeUser.tokenVersion ?? 0;
    if (tokenVersion !== currentVersion) {
      return sendResponse(
        res,
        {
          success: false,
          message: 'Session has been invalidated. Please log in again.',
          data: null,
          error: 'Unauthorized',
        },
        401
      );
    }

    req.user = {
      ...decoded,
      id: String(activeUser._id),
      role: activeUser.role,
      email: activeUser.email,
      name: activeUser.name,
    };

    const isWriteMethod = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    const fullPath = `${req.baseUrl || ''}${req.path || ''}`;
    const isExemptPath = /\/(auth|settings|health|notifications)/.test(fullPath);
    if (isWriteMethod && !isExemptPath && activeUser.role !== 'admin') {
      const sys = await getSystemSettings();
      if (sys.maintenanceMode) {
        return sendResponse(
          res,
          {
            success: false,
            message: 'System is currently in maintenance mode. Please try again later.',
            data: null,
          },
          503
        );
      }
    }

    next();
  } catch (error) {
    return sendResponse(
      res,
      {
        success: false,
        message: 'Invalid or expired token',
        data: null,
        error: error.message,
      },
      401
    );
  }
};
