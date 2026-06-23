// src/controllers/note.controller.js

const Note = require('../models/Note');
const User = require('../models/User');
const { success, created, notFound, error } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/error.middleware');

// ── GET /api/notes?type=general&year= ────────────────────────────────────────
// ── GET /api/notes?type=private&student= ─────────────────────────────────────
const getNotes = asyncHandler(async (req, res) => {
  const { type, year, student: studentId } = req.query;

  const filter = {};
  if (type) filter.type = type;

  if (type === 'general' && year)      filter.academicYear = year;
  if (type === 'private' && studentId) filter.student      = studentId;

  const notes = await Note
    .find(filter)
    .populate('student',   'name code')
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .lean();

  return success(res, { notes, total: notes.length });
});

// ── GET /api/notes/student/:studentId ────────────────────────────────────────
// Returns both general (for student's year) and private notes for a student.
// Used by the student-facing page.
const getStudentNotes = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const student = await User.findOne({ _id: studentId, role: 'student' }).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const [generalNotes, privateNotes] = await Promise.all([
    Note.find({ type: 'general', academicYear: student.academicYear })
        .sort({ createdAt: -1 })
        .lean(),
    Note.find({ type: 'private', student: studentId })
        .sort({ createdAt: -1 })
        .lean(),
  ]);

  return success(res, {
    student: { _id: student._id, name: student.name, academicYear: student.academicYear },
    generalNotes,
    privateNotes,
  });
});

// ── POST /api/notes ───────────────────────────────────────────────────────────
const createNote = asyncHandler(async (req, res) => {
  const { type, text, academicYear, studentId } = req.body;

  // For private notes: verify student exists
  if (type === 'private') {
    const student = await User.findOne({ _id: studentId, role: 'student' }).lean();
    if (!student) return notFound(res, 'الطالب غير موجود');
  }

  const note = await Note.create({
    type,
    text,
    academicYear: type === 'general' ? academicYear : null,
    student:      type === 'private' ? studentId    : null,
    createdBy:    req.user.userId,
  });

  await note.populate('student', 'name code');
  return created(res, { note }, 'تم إضافة الملاحظة بنجاح');
});

// ── DELETE /api/notes/:id ─────────────────────────────────────────────────────
const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) return notFound(res, 'الملاحظة غير موجودة');

  await note.deleteOne();
  return success(res, {}, 'تم حذف الملاحظة بنجاح');
});

module.exports = { getNotes, getStudentNotes, createNote, deleteNote };