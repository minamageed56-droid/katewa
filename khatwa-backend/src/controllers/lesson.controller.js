// src/controllers/lesson.controller.js

const mongoose = require('mongoose');
const Lesson   = require('../models/Lesson');
const WatchLog = require('../models/WatchLog');
const User     = require('../models/User');
const { success, created, notFound, error } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/error.middleware');

// ── GET /api/lessons?year=&type= ─────────────────────────────────────────────
// Teacher: sees all (published + draft).
// Student: sees published only — enforced in student.routes.
const getLessons = asyncHandler(async (req, res) => {
  const { year, type, publishedOnly } = req.query;

  const filter = {};
  if (year)          filter.academicYear = year;
  if (type)          filter.type         = type;
  if (publishedOnly === 'true') filter.published = true;

  const lessons = await Lesson
    .find(filter)
    .sort({ academicYear: 1, order: 1 })
    .lean();

  // Attach watch counts per lesson (teacher view)
  if (publishedOnly !== 'true') {
    const lessonIds  = lessons.map((l) => l._id);
    const watchCounts = await WatchLog.aggregate([
      { $match: { lesson: { $in: lessonIds } } },
      { $group: { _id: '$lesson', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    watchCounts.forEach((w) => { countMap[w._id.toString()] = w.count; });
    lessons.forEach((l) => { l.watchCount = countMap[l._id.toString()] || 0; });
  }

  return success(res, { lessons, total: lessons.length });
});

// ── GET /api/lessons/:id ──────────────────────────────────────────────────────
const getLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id).lean();
  if (!lesson) return notFound(res, 'الدرس غير موجود');
  return success(res, { lesson });
});

// ── POST /api/lessons ─────────────────────────────────────────────────────────
const createLesson = asyncHandler(async (req, res) => {
  const {
    title, academicYear, type, order, published,
    videoUrl, duration, thumbnailUrl,
    fileUrl, fileType, fileSize,
    requirePreviousLesson, previousLesson,
  } = req.body;

  // Auto-set order if not provided
  let lessonOrder = order;
  if (!lessonOrder) {
    const last = await Lesson
      .findOne({ academicYear, type })
      .sort({ order: -1 })
      .select('order')
      .lean();
    lessonOrder = (last?.order || 0) + 1;
  }

  const lesson = await Lesson.create({
    title, academicYear, type,
    order:      lessonOrder,
    published:  published  || false,
    videoUrl:   videoUrl   || null,
    duration:   duration   || null,
    thumbnailUrl: thumbnailUrl || null,
    fileUrl:    fileUrl    || null,
    fileType:   fileType   || null,
    fileSize:   fileSize   || null,
    requirePreviousLesson: requirePreviousLesson || false,
    previousLesson: previousLesson || null,
    uploadedBy: req.user.userId,
  });

  return created(res, { lesson }, 'تم إضافة الدرس بنجاح');
});

// ── PUT /api/lessons/:id ──────────────────────────────────────────────────────
const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return notFound(res, 'الدرس غير موجود');

  const fields = [
    'title', 'order', 'published',
    'videoUrl', 'duration', 'thumbnailUrl',
    'fileUrl', 'fileType', 'fileSize',
    'requirePreviousLesson', 'previousLesson',
  ];
  fields.forEach((f) => { if (req.body[f] !== undefined) lesson[f] = req.body[f]; });

  await lesson.save();
  return success(res, { lesson }, 'تم تعديل الدرس بنجاح');
});

// ── DELETE /api/lessons/:id ───────────────────────────────────────────────────
const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return notFound(res, 'الدرس غير موجود');

  // Clean up watch logs
  await WatchLog.deleteMany({ lesson: lesson._id });
  await lesson.deleteOne();

  return success(res, {}, 'تم حذف الدرس بنجاح');
});

// ── PATCH /api/lessons/:id/publish ───────────────────────────────────────────
const togglePublish = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return notFound(res, 'الدرس غير موجود');

  lesson.published = !lesson.published;
  await lesson.save();

  const msg = lesson.published ? 'تم نشر الدرس' : 'تم إخفاء الدرس';
  return success(res, { published: lesson.published }, msg);
});

// ── PATCH /api/lessons/reorder ────────────────────────────────────────────────
// Bulk reorder: [{ lessonId, order }]
const reorderLessons = asyncHandler(async (req, res) => {
  const { lessons } = req.body;

  const ops = lessons.map(({ lessonId, order }) => ({
    updateOne: {
      filter: { _id: lessonId },
      update: { $set: { order } },
    },
  }));

  await Lesson.bulkWrite(ops);
  return success(res, {}, 'تم تحديث ترتيب الدروس بنجاح');
});

// ── GET /api/lessons/:id/viewers ─────────────────────────────────────────────
// Returns who has watched and who hasn't for a lesson.
const getViewers = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id).lean();
  if (!lesson) return notFound(res, 'الدرس غير موجود');

  // All students in this academic year
  const students = await User
    .find({ role: 'student', academicYear: lesson.academicYear, isActive: true })
    .select('_id name codePlain avatar')
    .sort({ name: 1 })
    .lean();

  // Who has a watch log for this lesson
  const logs = await WatchLog
    .find({ lesson: lesson._id })
    .select('student watchedAt completed watchDuration')
    .lean();

  const watchedSet = new Map();
  logs.forEach((l) => { watchedSet.set(l.student.toString(), l); });

  const watched    = [];
  const notWatched = [];

  students.forEach((s) => {
    const log = watchedSet.get(s._id.toString());
    if (log) {
      watched.push({ ...s, watchedAt: log.watchedAt, completed: log.completed });
    } else {
      notWatched.push(s);
    }
  });

  return success(res, {
    lesson:  { _id: lesson._id, title: lesson.title },
    summary: { total: students.length, watched: watched.length, notWatched: notWatched.length },
    watched,
    notWatched,
  });
});

// ── POST /api/lessons/:id/watch ───────────────────────────────────────────────
// Student marks a lesson as watched (upsert).
const markWatched = asyncHandler(async (req, res) => {
  const { watchDuration = 0, completed = false } = req.body;
  const studentId = req.user.userId;

  const lesson = await Lesson.findById(req.params.id).lean();
  if (!lesson) return notFound(res, 'الدرس غير موجود');
  if (!lesson.published) return error(res, 'هذا الدرس غير متاح حالياً', 403);

  // Future: check requirePreviousLesson here before allowing watch

  const log = await WatchLog.findOneAndUpdate(
    { lesson: lesson._id, student: studentId },
    {
      $set: {
        watchedAt:     new Date(),
        completed,
      },
      $max: { watchDuration },  // keep the highest duration recorded
    },
    { upsert: true, new: true }
  );

  return success(res, { log }, 'تم تسجيل المشاهدة بنجاح');
});

module.exports = {
  getLessons, getLesson, createLesson, updateLesson,
  deleteLesson, togglePublish, reorderLessons,
  getViewers, markWatched,
};