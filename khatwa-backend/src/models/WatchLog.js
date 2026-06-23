// src/models/WatchLog.js
// Records each student's watch status per lesson.
// One document per (lesson, student) — enforced by unique compound index.
//
// Future use:
//   - watchDuration: verify student actually watched (e.g. > 80% of video)
//   - completed: gate access to next lesson via requirePreviousLesson

const mongoose = require('mongoose');

const watchLogSchema = new mongoose.Schema(
  {
    lesson: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Lesson',
      required: [true, 'الدرس مطلوب'],
    },

    student: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: [true, 'الطالب مطلوب'],
    },

    // When the student first watched
    watchedAt: {
      type:    Date,
      default: Date.now,
    },

    // Total seconds watched (for future completion verification)
    watchDuration: {
      type:    Number,
      default: 0,
      min:     0,
    },

    // true when student has watched enough to be considered "complete"
    // Threshold can be configured later (e.g. watchDuration > 80% of video length)
    completed: {
      type:    Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
// One log per student per lesson
watchLogSchema.index({ lesson: 1, student: 1 }, { unique: true });
// Fast: how many students watched a lesson
watchLogSchema.index({ lesson: 1 });
// Fast: what has a student watched
watchLogSchema.index({ student: 1 });

module.exports = mongoose.model('WatchLog', watchLogSchema);