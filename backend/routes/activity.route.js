/**
 * Activity Routes
 * Handles CRUD operations for activities.
 */

const express = require('express');
const router = express.Router();

// Controllers and Middlewares
const activityController = require('../controllers/activity.controller');
const authMiddleware = require('../middleware/auth.middleware');

const roleMiddleware = require('../middleware/roleMiddleware');

// Restrict activity CRUD to Admin & Faculty (Delete Admin only)
router.use(authMiddleware);

/**
 * @route   POST /api/activities
 * @desc    Create new activity
 * @access  Private (Admin, Faculty)
 */
router.post('/', roleMiddleware(['admin', 'faculty']), activityController.createActivity);

/**
 * @route   GET /api/activities
 * @desc    Get all activities
 * @access  Private (Admin, Faculty)
 */
router.get('/', roleMiddleware(['admin', 'faculty']), activityController.getAllActivities);

/**
 * @route   GET /api/activities/:id
 * @desc    Get single activity by ID
 * @access  Private (Admin, Faculty)
 */
router.get('/:id', roleMiddleware(['admin', 'faculty']), activityController.getActivityById);

/**
 * @route   PUT /api/activities/:id
 * @desc    Update activity by ID
 * @access  Private (Admin, Faculty)
 */
router.put('/:id', roleMiddleware(['admin', 'faculty']), activityController.updateActivity);

/**
 * @route   DELETE /api/activities/:id
 * @desc    Delete activity by ID
 * @access  Private (Admin Only)
 */
router.delete('/:id', roleMiddleware(['admin']), activityController.deleteActivity);

module.exports = router;
