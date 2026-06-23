// src/routes/exam.routes.js

const express = require('express');
const router  = express.Router();

const {
  getExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
  changeStatus,
  submitExam,
  uploadModelAnswer: uploadModelAnswerController,
  deleteModelAnswer: deleteModelAnswerController
} = require('../controllers/exam.controller');

const { validate }     = require('../middleware/validate.middleware');
const { isTeacher }    = require('../middleware/auth.middleware');
const { uploadModelAnswer } = require('../config/multer');
const {
  createExamSchema, updateExamSchema, changeStatusSchema, submitAnswersSchema,
} = require('./exam.schemas');

// GET  /api/exams?year=&status=
router.get('/',    getExams);

// GET  /api/exams/:id
router.get('/:id', getExam);

// POST /api/exams
router.post('/', isTeacher, validate(createExamSchema), createExam);

// PUT  /api/exams/:id
router.put('/:id', isTeacher, validate(updateExamSchema), updateExam);

// DELETE /api/exams/:id
router.delete('/:id', isTeacher, deleteExam);

// PATCH /api/exams/:id/status
router.patch('/:id/status', isTeacher, validate(changeStatusSchema), changeStatus);

// POST /api/exams/:id/submit (Student solve exam)
router.post('/:id/submit', validate(submitAnswersSchema), submitExam);

// POST /api/exams/:id/model-answer (Teacher upload key)
router.post('/:id/model-answer', isTeacher, uploadModelAnswer.single('file'), uploadModelAnswerController);

// DELETE /api/exams/:id/model-answer (Teacher delete key)
router.delete('/:id/model-answer', isTeacher, deleteModelAnswerController);

module.exports = router;