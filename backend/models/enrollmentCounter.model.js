/**
 * Enrollment Counter Model
 * Maintains atomic, monotonically increasing sequence counters per
 * admission year + department code (e.g. "24CE", "24IT", "25CE").
 * Counters are never decremented so deleted students' enrollment numbers
 * are never reused.
 */
const mongoose = require('mongoose');

const enrollmentCounterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    seq: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('EnrollmentCounter', enrollmentCounterSchema);
