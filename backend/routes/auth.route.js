/**
 * Authentication Routes
 * Handles user authentication and authorization processes.
 */

const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const isTestEnv = process.env.NODE_ENV === 'test';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 10000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
    data: null,
    error: 'Rate limit exceeded',
  },
});

const publicDeletionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 10000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many deletion requests. Please try again later.',
    data: null,
    error: 'Rate limit exceeded',
  },
});

// Controllers and Middlewares
const authController = require('../controllers/auth.controller');
const accountDeletionController = require('../controllers/accountDeletion.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validateRequest = require('../middleware/validateRequest');
const upload = require('../utils/upload');

const { rejectAdminCreation } = require('../middleware/adminGuard');

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  authLimiter,
  rejectAdminCreation,
  [
    body('name').notEmpty().withMessage('Name is required'),

    body('email').isEmail().withMessage('Valid email is required'),

    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),

    body('role')
      .optional()
      .isIn(['student', 'faculty'])
      .withMessage('Role must be one of: student, faculty'),
  ],
  validateRequest,
  authController.register
);

/**
 * @route   GET /api/v1/auth/academic-options
 * @desc    Get dynamic academic options (Departments, Semesters, Academic Years)
 * @access  Public
 */
router.get('/academic-options', authController.getAcademicOptions);

/**
 * @route   POST /api/v1/auth/validate-email
 * @desc    Validate email availability and MX records
 * @access  Public
 */
router.post(
  '/validate-email',
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  authController.validateEmail
);

/**
 * @route   POST /api/v1/auth/verify-otp
 * @desc    Verify OTP and create account
 * @access  Public
 */
router.post(
  '/verify-otp',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('otp')
      .isLength({ min: 6, max: 6 })
      .withMessage('OTP must be exactly 6 digits'),
  ],
  validateRequest,
  authController.verifyOtp
);

/**
 * @route   POST /api/v1/auth/resend-otp
 * @desc    Resend OTP with rate limits
 * @access  Public
 */
router.post(
  '/resend-otp',
  authLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  authController.resendOtp
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user and return token
 * @access  Public
 */
router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),

    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Handle forgot password request
 * @access  Public
 */
router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  authController.forgotPassword
);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset user password
 * @access  Public
 */
router.post(
  '/reset-password',
  authLimiter,
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  authController.resetPassword
);

/**
 * @route POST /api/v1/auth/logout
 * @desc  Logout current user (convenience)
 * @access Private
 */
router.post('/logout', authMiddleware, authController.logout);

/**
 * @route   GET /api/v1/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', authMiddleware, authController.getProfile);

/**
 * @route   PUT /api/v1/auth/profile
 * @desc    Update current user profile
 * @access  Private
 */
router.put(
  '/profile',
  authMiddleware,
  upload.single('avatar'),
  authController.updateProfile
);

/**
 * @route   POST /api/v1/auth/verify-password
 * @desc    Verify current password for authenticated user
 * @access  Private
 */
router.post(
  '/verify-password',
  authMiddleware,
  [body('password').notEmpty().withMessage('Current password is required')],
  validateRequest,
  authController.verifyPassword
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post('/change-password', authMiddleware, authController.changePassword);

/**
 * @route   PATCH /api/v1/auth/settings
 * @desc    Update current user settings
 * @access  Private
 */
router.patch('/settings', authMiddleware, authController.updateSettings);

/**
 * @route   GET /api/v1/auth/deletion-request
 * @desc    Get current user's account deletion request status
 * @access  Private
 */
router.get(
  '/deletion-request',
  authMiddleware,
  accountDeletionController.getMyStatus
);

/**
 * @route   POST /api/v1/auth/deletion-request
 * @desc    Submit authenticated permanent account deletion request
 * @access  Private
 */
router.post(
  '/deletion-request',
  authMiddleware,
  [
    body('password').notEmpty().withMessage('Password is required'),
    body('confirmationText')
      .notEmpty()
      .withMessage('Confirmation text DELETE is required'),
  ],
  validateRequest,
  accountDeletionController.createMyRequest
);

/**
 * @route   DELETE /api/v1/auth/deletion-request
 * @desc    Cancel current user's pending account deletion request
 * @access  Private
 */
router.delete(
  '/deletion-request',
  authMiddleware,
  accountDeletionController.cancelMyRequest
);

/**
 * @route   POST /api/v1/auth/deletion-request/public/send-otp
 * @desc    Send 6-digit OTP to verify identity for public web deletion
 * @access  Public
 */
router.post(
  '/deletion-request/public/send-otp',
  publicDeletionLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  accountDeletionController.sendPublicOtp
);

/**
 * @route   POST /api/v1/auth/deletion-request/public
 * @desc    Submit account deletion request from public web portal (no login required)
 * @access  Public
 */
router.post(
  '/deletion-request/public',
  publicDeletionLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('confirmationText')
      .notEmpty()
      .withMessage('Confirmation text DELETE is required'),
  ],
  validateRequest,
  accountDeletionController.submitPublicRequest
);

/**
 * @route   POST /api/v1/auth/deletion-request/public/status
 * @desc    Check pending deletion request status from public web portal
 * @access  Public
 */
router.post(
  '/deletion-request/public/status',
  publicDeletionLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  accountDeletionController.checkPublicStatus
);

/**
 * @route   POST /api/v1/auth/deletion-request/public/cancel
 * @desc    Cancel pending deletion request from public web portal
 * @access  Public
 */
router.post(
  '/deletion-request/public/cancel',
  publicDeletionLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  accountDeletionController.cancelPublicRequest
);

/**
 * @route   DELETE /api/v1/auth/account
 * @desc    Delete current user account
 * @access  Private
 */
router.delete(
  '/account',
  authMiddleware,
  [
    body('password').notEmpty().withMessage('Current password is required'),
    body('confirmationText')
      .equals('DELETE')
      .withMessage('Confirmation text must equal DELETE'),
  ],
  validateRequest,
  authController.deleteAccount
);

module.exports = router;
