// src/models/ExamSubmission.js
// Stores details of a student's submission for an exam.

const mongoose = require('mongoose');

const examSubmissionSchema = new mongoose.Schema(
  {
    student: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: [true, 'الطالب مطلوب'],
    },

    exam: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Exam',
      required: [true, 'الامتحان مطلوب'],
    },

    answers: [
      {
        questionId: {
          type:     mongoose.Schema.Types.ObjectId,
          required: true,
        },
        selectedAnswer: {
          type:     String,
          required: true,
          trim:     true,
        },
        isCorrect: {
          type:     Boolean,
          required: true,
        },
      },
    ],

    score: {
      type:     Number,
      required: true,
      min:      0,
    },

    submittedAt: {
      type:    Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// One submission per student per exam
examSubmissionSchema.index({ student: 1, exam: 1 }, { unique: true });
examSubmissionSchema.index({ exam: 1 });
examSubmissionSchema.index({ student: 1 });

module.exports = mongoose.model('ExamSubmission', examSubmissionSchema);
