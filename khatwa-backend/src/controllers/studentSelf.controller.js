// src/controllers/studentSelf.controller.js
// All endpoints here require role === 'student'.
// The student can only see their own data.

const mongoose  = require('mongoose');
const User      = require('../models/User');
const Attendance= require('../models/Attendance');
const Payment   = require('../models/Payment');
const Grade     = require('../models/Grade');
const Lesson    = require('../models/Lesson');
const WatchLog  = require('../models/WatchLog');
const Note      = require('../models/Note');
const Point     = require('../models/Point');
const { buildStudentReport } = require('../services/report.service');
const { success, notFound, error } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/error.middleware');

// ── GET /api/student/me ───────────────────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  const student = await User
    .findById(req.user.userId)
    .populate('group', 'name academicYear days time')
    .lean();

  if (!student) return notFound(res, 'المستخدم غير موجود');
  delete student.refreshToken;

  return success(res, { student });
});

// ── GET /api/student/attendance ───────────────────────────────────────────────
const getMyAttendance = asyncHandler(async (req, res) => {
  const { from, to, page = 1, limit = 30 } = req.query;
  const studentId = req.user.userId;

  const filter = { student: studentId };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to)   filter.date.$lte = to;
  }

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await Attendance.countDocuments(filter);

  const records = await Attendance
    .find(filter)
    .sort({ date: -1 })
    .skip(skip)
    .limit(Number(limit))
    .select('date status note')
    .lean();

  const stats = await Attendance.aggregate([
    { $match: { student: new mongoose.Types.ObjectId(studentId) } },
    {
      $group: {
        _id:     null,
        total:   { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        absent:  { $sum: { $cond: [{ $eq: ['$status', 'absent']  }, 1, 0] } },
      },
    },
  ]);

  const s = stats[0] || { total: 0, present: 0, absent: 0 };

  return success(res, {
    records,
    summary: {
      total:      s.total,
      present:    s.present,
      absent:     s.absent,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
    },
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
  });
});

// ── GET /api/student/payments ─────────────────────────────────────────────────
const getMyPayments = asyncHandler(async (req, res) => {
  const studentId = req.user.userId;

  const payments = await Payment
    .find({ student: studentId })
    .sort({ createdAt: -1 })
    .lean();

  const totalRequired = payments.reduce((s, p) => s + p.requiredAmount, 0);
  const totalPaid     = payments.reduce((s, p) => s + p.paidAmount,     0);

  return success(res, {
    payments,
    summary: {
      totalRequired,
      totalPaid,
      totalRemaining: Math.max(0, totalRequired - totalPaid),
      status: totalRequired > 0 && totalPaid >= totalRequired ? 'مكتمل' : 'غير مكتمل',
    },
  });
});

// ── GET /api/student/grades ───────────────────────────────────────────────────
const getMyGrades = asyncHandler(async (req, res) => {
  const studentId = req.user.userId;

  const grades = await Grade
    .find({ student: studentId })
    .populate('exam', 'title maxScore examDate academicYear')
    .sort({ createdAt: -1 })
    .lean();

  const totalScore = grades.reduce((s, g) => s + g.score, 0);
  const totalMax   = grades.reduce((s, g) => s + (g.exam?.maxScore || 0), 0);

  return success(res, {
    grades,
    summary: {
      examCount:  grades.length,
      totalScore,
      totalMax,
      percentage: totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0,
    },
  });
});

// ── GET /api/student/points ───────────────────────────────────────────────────
const getMyPoints = asyncHandler(async (req, res) => {
  const studentId = req.user.userId;
  const { page = 1, limit = 20 } = req.query;

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await Point.countDocuments({ student: studentId });

  const transactions = await Point
    .find({ student: studentId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit))
    .lean();

  const balanceAgg = await Point.aggregate([
    { $match: { student: new mongoose.Types.ObjectId(studentId) } },
    {
      $group: {
        _id: null,
        balance: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'add'] },
              '$amount',
              { $multiply: ['$amount', -1] },
            ],
          },
        },
      },
    },
  ]);

  return success(res, {
    balance:      balanceAgg[0]?.balance || 0,
    transactions,
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
  });
});

// ── GET /api/student/rank ─────────────────────────────────────────────────────
const getMyRank = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user.userId).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const Grade = mongoose.model('Grade');
  const rankings = await Grade.aggregate([
    {
      $lookup: {
        from: 'exams', localField: 'exam', foreignField: '_id', as: 'examData',
      },
    },
    { $unwind: '$examData' },
    {
      $match: {
        'examData.academicYear': student.academicYear,
        'examData.status': { $ne: 'draft' },
      },
    },
    {
      $lookup: {
        from: 'users', localField: 'student', foreignField: '_id', as: 'studentData',
        pipeline: [{ $match: { isActive: true } }, { $project: { name: 1 } }],
      },
    },
    { $unwind: '$studentData' },
    { $group: { _id: '$student', totalScore: { $sum: '$score' } } },
    { $sort: { totalScore: -1 } },
    { $setWindowFields: { sortBy: { totalScore: -1 }, output: { rank: { $rank: {} } } } },
  ]);

  const mine = rankings.find((r) => r._id.toString() === req.user.userId);

  return success(res, {
    rank:       mine?.rank       || null,
    totalScore: mine?.totalScore || 0,
    outOf:      rankings.length,
    academicYear: student.academicYear,
  });
});

// ── GET /api/student/notes ────────────────────────────────────────────────────
const getMyNotes = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user.userId).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const [generalNotes, privateNotes] = await Promise.all([
    Note.find({ type: 'general', academicYear: student.academicYear })
        .sort({ createdAt: -1 }).lean(),
    Note.find({ type: 'private', student: req.user.userId })
        .sort({ createdAt: -1 }).lean(),
  ]);

  const enrichedGeneral = generalNotes.map(n => ({
    ...n,
    isRead: n.readBy ? n.readBy.some(id => id.toString() === req.user.userId) : false
  }));

  const enrichedPrivate = privateNotes.map(n => ({
    ...n,
    isRead: n.readBy ? n.readBy.some(id => id.toString() === req.user.userId) : false
  }));

  return success(res, { generalNotes: enrichedGeneral, privateNotes: enrichedPrivate });
});

// ── GET /api/student/notes/unread-count ──────────────────────────────────────────
const getUnreadNotesCount = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user.userId).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const unreadPrivateCount = await Note.countDocuments({
    type: 'private',
    student: req.user.userId,
    readBy: { $ne: req.user.userId },
  });

  const unreadGeneralCount = await Note.countDocuments({
    type: 'general',
    academicYear: student.academicYear,
    readBy: { $ne: req.user.userId },
  });

  return success(res, { count: unreadPrivateCount + unreadGeneralCount });
});

// ── PATCH /api/student/notes/read-all ───────────────────────────────────────────
const readAllNotes = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user.userId).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  // Mark general notes for this year as read
  await Note.updateMany(
    { type: 'general', academicYear: student.academicYear, readBy: { $ne: req.user.userId } },
    { $addToSet: { readBy: req.user.userId } }
  );

  // Mark private notes for this student as read
  await Note.updateMany(
    { type: 'private', student: req.user.userId, readBy: { $ne: req.user.userId } },
    { $addToSet: { readBy: req.user.userId } }
  );

  return success(res, {}, 'تم تحديد جميع الملاحظات كمقروءة');
});

// ── GET /api/student/lessons ──────────────────────────────────────────────────
// Returns published lessons for student's academic year with watch status.
const getMyLessons = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user.userId).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const { type } = req.query;
  const filter = { academicYear: student.academicYear, published: true };
  if (type) filter.type = type;

  const lessons = await Lesson.find(filter).sort({ order: 1 }).lean();

  // Get this student's watch logs
  const lessonIds = lessons.map((l) => l._id);
  const watchLogs = await WatchLog
    .find({ student: req.user.userId, lesson: { $in: lessonIds } })
    .select('lesson watchedAt completed watchDuration')
    .lean();

  const watchMap = {};
  watchLogs.forEach((w) => { watchMap[w.lesson.toString()] = w; });

  const enriched = lessons.map((l) => {
    const log = watchMap[l._id.toString()];
    return {
      ...l,
      watched:       !!log,
      watchedAt:     log?.watchedAt     || null,
      completed:     log?.completed     || false,
      watchDuration: log?.watchDuration || 0,
    };
  });

  const watchedCount = enriched.filter((l) => l.watched).length;

  return success(res, {
    lessons: enriched,
    total:   enriched.length,
    progress: {
      watched: watchedCount,
      total:   enriched.length,
      percentage: enriched.length > 0
        ? Math.round((watchedCount / enriched.length) * 100)
        : 0,
    },
  });
});

// ── GET /api/student/report ───────────────────────────────────────────────────
const getMyReport = asyncHandler(async (req, res) => {
  const student = await User
    .findById(req.user.userId)
    .populate('group', 'name academicYear')
    .lean();

  if (!student) return notFound(res, 'الطالب غير موجود');

  const report = await buildStudentReport(student);
  return success(res, { report });
});

module.exports = {
  getMe,
  getMyAttendance,
  getMyPayments,
  getMyGrades,
  getMyPoints,
  getMyRank,
  getMyNotes,
  getUnreadNotesCount,
  readAllNotes,
  getMyLessons,
  getMyReport,
};