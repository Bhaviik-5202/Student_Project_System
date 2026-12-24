/**
 * Timeline Routes
 * Handles CRUD operations for timelines.
 */

const express = require('express');
const router = express.Router();

// Controllers and Middlewares
const timelineController = require('../controllers/timeline.controller');
const authMiddleware = require('../middleware/auth.middleware');

const roleMiddleware = require('../middleware/roleMiddleware');

/**
 * @route   POST /api/v1/timelines
 * @desc    Create a new timeline
 * @access  Private (Admin, Faculty)
 */
router.post(
  '/',
  authMiddleware,
  roleMiddleware(['admin', 'faculty']),
  timelineController.createTimeline
);

/**
 * @route   GET /api/v1/timelines
 * @desc    Retrieve all timelines
 * @access  Private (Authenticated Users)
 */
router.get('/', authMiddleware, timelineController.getAllTimelines);

/**
 * @route   GET /api/v1/timelines/project/:projectId
 * @desc    Retrieve all timeline events for a specific project
 * @access  Private (Authenticated Users)
 */
router.get(
  '/project/:projectId',
  authMiddleware,
  timelineController.getTimelineEventsByProject
);

/**
 * @route   GET /api/v1/timelines/:id
 * @desc    Retrieve a specific timeline by ID
 * @access  Private (Authenticated Users)
 */
router.get('/:id', authMiddleware, timelineController.getTimelineById);

/**
 * @route   PUT /api/v1/timelines/:id
 * @desc    Update an existing timeline
 * @access  Private (Admin, Faculty)
 */
router.put(
  '/:id',
  authMiddleware,
  roleMiddleware(['admin', 'faculty']),
  timelineController.updateTimeline
);

/**
 * @route   DELETE /api/v1/timelines/:id
 * @desc    Delete a timeline
 * @access  Private (Admin, Faculty)
 */
router.delete(
  '/:id',
  authMiddleware,
  roleMiddleware(['admin', 'faculty']),
  timelineController.deleteTimeline
);

module.exports = router;
