// src/routes/note.routes.js
const express = require('express');
const router  = express.Router();
const { getNotes, getStudentNotes, createNote, deleteNote } = require('../controllers/note.controller');
const { isTeacher } = require('../middleware/auth.middleware');
const { validate }  = require('../middleware/validate.middleware');
const { createNoteSchema } = require('./misc.schemas');

// GET /api/notes?type=general&year=
// GET /api/notes?type=private&student=
router.get('/', isTeacher, getNotes);

// GET /api/notes/student/:studentId  — used by student page
router.get('/student/:studentId', getStudentNotes);

// POST /api/notes
router.post('/', isTeacher, validate(createNoteSchema), createNote);

// DELETE /api/notes/:id
router.delete('/:id', isTeacher, deleteNote);

module.exports = router;