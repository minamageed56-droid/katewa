// src/models/Note.js
// Two types:
//   general  → visible to all students in a specific academicYear
//   private  → visible only to a specific student

const mongoose = require('mongoose');

const ACADEMIC_YEARS = [
  'first-prep', 'second-prep', 'third-prep', 'first-sec', 'second-sec',
];

const noteSchema = new mongoose.Schema(
  {
    type: {
      type:     String,
      enum:     { values: ['general', 'private'], message: 'النوع يجب أن يكون general أو private' },
      required: [true, 'نوع الملاحظة مطلوب'],
    },

    text: {
      type:      String,
      required:  [true, 'نص الملاحظة مطلوب'],
      trim:      true,
      minlength: [2,   'الملاحظة قصيرة جداً'],
      maxlength: [1000, 'الملاحظة طويلة جداً'],
    },

    // Required when type === 'general'
    academicYear: {
      type:    String,
      enum:    { values: ACADEMIC_YEARS, message: 'السنة الدراسية غير صحيحة' },
      default: null,
    },

    // Required when type === 'private'
    student: {
      type:    mongoose.Schema.Types.ObjectId,
      ref:     'User',
      default: null,
    },

    createdBy: {
      type:    mongoose.Schema.Types.ObjectId,
      ref:     'User',
      default: null,
    },

    readBy: {
      type:    [mongoose.Schema.Types.ObjectId],
      ref:     'User',
      default: [],
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
noteSchema.index({ type: 1, academicYear: 1 });   // general notes by year
noteSchema.index({ type: 1, student: 1 });         // private notes by student
noteSchema.index({ createdAt: -1 });

// ── Validate: general must have academicYear, private must have student ────────
noteSchema.pre('validate', function (next) {
  if (this.type === 'general' && !this.academicYear) {
    this.invalidate('academicYear', 'السنة الدراسية مطلوبة للملاحظات العامة');
  }
  if (this.type === 'private' && !this.student) {
    this.invalidate('student', 'الطالب مطلوب للملاحظات الخاصة');
  }
  next();
});

module.exports = mongoose.model('Note', noteSchema);