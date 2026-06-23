// src/routes/lesson.routes.js
const express = require('express');
const router  = express.Router();

const {
  getLessons, getLesson, createLesson, updateLesson,
  deleteLesson, togglePublish, reorderLessons,
  getViewers, markWatched,
} = require('../controllers/lesson.controller');

const { isTeacher, isStudent } = require('../middleware/auth.middleware');
const { validate }             = require('../middleware/validate.middleware');
const {
  createLessonSchema, updateLessonSchema, reorderLessonsSchema, watchSchema,
} = require('./misc.schemas');

// ── Reorder (before /:id to avoid conflict) ───────────────────────────────────
router.patch('/reorder', isTeacher, validate(reorderLessonsSchema), reorderLessons);

// ── List & single ─────────────────────────────────────────────────────────────
router.get('/',    getLessons);
router.get('/:id', getLesson);

// ── Teacher CRUD ──────────────────────────────────────────────────────────────
router.post('/',   isTeacher, validate(createLessonSchema), createLesson);
router.put('/:id', isTeacher, validate(updateLessonSchema), updateLesson);
router.delete('/:id', isTeacher, deleteLesson);

// ── Publish toggle ────────────────────────────────────────────────────────────
router.patch('/:id/publish', isTeacher, togglePublish);

// ── Viewers (teacher only) ────────────────────────────────────────────────────
router.get('/:id/viewers', isTeacher, getViewers);

// ── Mark watched (student only) ───────────────────────────────────────────────
router.post('/:id/watch', isStudent, validate(watchSchema), markWatched);

module.exports = router;