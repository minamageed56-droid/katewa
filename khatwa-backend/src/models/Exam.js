// src/models/Exam.js
// Represents an exam/quiz for a specific academic year.

const mongoose = require('mongoose');

const ACADEMIC_YEARS = [
  'first-prep', 'second-prep', 'third-prep', 'first-sec', 'second-sec',
];

const examSchema = new mongoose.Schema(
  {
    title: {
      type:      String,
      required:  [true, 'عنوان الامتحان مطلوب'],
      trim:      true,
      minlength: [2,   'العنوان يجب أن يكون حرفين على الأقل'],
      maxlength: [150, 'العنوان طويل جداً'],
    },

    academicYear: {
      type:     String,
      enum:     { values: ACADEMIC_YEARS, message: 'السنة الدراسية غير صحيحة' },
      required: [true, 'السنة الدراسية مطلوبة'],
    },

    maxScore: {
      type:     Number,
      required: [true, 'الدرجة الكاملة مطلوبة'],
      min:      [1,    'الدرجة الكاملة يجب أن تكون أكبر من صفر'],
    },

    // draft → teacher still editing
    // published → visible to students & grades can be entered
    // closed → finalized, no more grade edits
    status: {
      type:    String,
      enum:    ['draft', 'published', 'closed'],
      default: 'draft',
    },

    examDate: {
      type:    Date,
      default: null,
    },

    description: {
      type:      String,
      trim:      true,
      default:   null,
      maxlength: [500, 'الوصف طويل جداً'],
    },

    createdBy: {
      type:    mongoose.Schema.Types.ObjectId,
      ref:     'User',
      default: null,
    },

    questions: {
      type: [
        {
          type: {
            type: String,
            enum: ['mcq', 'true_false'],
            required: [true, 'نوع السؤال مطلوب'],
          },
          questionText: {
            type: String,
            required: [true, 'نص السؤال مطلوب'],
            trim: true,
          },
          options: {
            type: [String],
            default: [],
          },
          correctAnswer: {
            type: String,
            required: [true, 'الإجابة الصحيحة مطلوبة'],
            trim: true,
          },
          points: {
            type: Number,
            default: 1,
            min: [1, 'النقاط يجب أن تكون 1 على الأقل'],
          },
        },
      ],
      default: [],
    },

    modelAnswer: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Pre-save hook: dynamically compute maxScore from questions if present
examSchema.pre('save', function (next) {
  if (this.questions && this.questions.length > 0) {
    this.maxScore = this.questions.reduce((sum, q) => sum + (q.points || 1), 0);
  }
  next();
});

// ── Indexes ───────────────────────────────────────────────────────────────────
examSchema.index({ academicYear: 1, status: 1 });
examSchema.index({ examDate: -1 });

module.exports = mongoose.model('Exam', examSchema);