/**
 * Health Check Routes
 * Used for system health monitoring and verification.
 */

const express = require('express');
const router = express.Router();
const { getPublicSystemSettings } = require('../utils/systemSettings');

/**
 * @route   GET /api/v1/health
 * @desc    Verify server health status
 * @access  Public
 */
router.get('/', async (req, res) => {
  const pub = await getPublicSystemSettings();
  res.status(200).json({
    success: true,
    data: {
      maintenanceMode: pub.maintenanceMode,
      academicYear: pub.academicYear,
      currentSemester: pub.currentSemester,
    },
    message: pub.maintenanceMode ? 'Maintenance Mode Active' : 'Health OK',
  });
});

module.exports = router;
