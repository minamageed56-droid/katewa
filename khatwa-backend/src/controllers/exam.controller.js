// src/controllers/exam.controller.js

const Exam  = require('../models/Exam');
const Grade = require('../models/Grade');
const ExamSubmission = require('../models/ExamSubmission');
const { success, created, notFound, error } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/error.middleware');

// ── GET /api/exams?year=&status= ──────────────────────────────────────────────
const getExams = asyncHandler(async (req, res) => {
  const { year, status } = req.query;

  const filter = {};
  if (req.user.role === 'student') {
    filter.academicYear = req.user.academicYear;
    filter.status = 'published';
  } else {
    if (year)   filter.academicYear = year;
    if (status) filter.status       = status;
  }

  const exams = await Exam
    .find(filter)
    .sort({ examDate: -1, createdAt: -1 })
    .lean();

  if (req.user.role === 'student') {
    // Attach student's solve status and score
    const solvedGrades = await Grade.find({ student: req.user.userId }).lean();
    const gradeMap = {};
    solvedGrades.forEach((g) => { gradeMap[g.exam.toString()] = g; });

    const result = exams.map((e) => {
      const grade = gradeMap[e._id.toString()];
      return {
        ...e,
        solved: !!grade,
        studentScore: grade ? grade.score : null,
      };
    });

    return success(res, { exams: result, total: result.length });
  }

  // Teacher View: Attach grade count per exam
  const examIds    = exams.map((e) => e._id);
  const gradeCounts = await Grade.aggregate([
    { $match: { exam: { $in: examIds } } },
    { $group: { _id: '$exam', count: { $sum: 1 } } },
  ]);

  const countMap = {};
  gradeCounts.forEach((g) => { countMap[g._id.toString()] = g.count; });

  const result = exams.map((e) => ({
    ...e,
    gradesEntered: countMap[e._id.toString()] || 0,
  }));

  return success(res, { exams: result, total: result.length });
});

// ── GET /api/exams/:id ────────────────────────────────────────────────────────
const getExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id).lean();
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  if (req.user.role === 'student') {
    // Restrict student access to their academic year
    if (exam.academicYear !== req.user.academicYear) {
      return error(res, 'غير مصرح لك بمشاهدة هذا الامتحان', 403);
    }
    // Restrict student access to published exams
    if (exam.status !== 'published') {
      return error(res, 'هذا الامتحان غير متاح حالياً', 403);
    }

    // Check if they have already solved it
    const submission = await ExamSubmission.findOne({
      student: req.user.userId,
      exam: exam._id,
    }).lean();

    if (submission) {
      // Return full exam including correct answers for review
      return success(res, { exam, submission });
    }

    // Haven't solved yet: strip correct answers from questions
    const safeQuestions = exam.questions.map((q) => {
      const { correctAnswer, ...rest } = q;
      return rest;
    });

    const safeExam = { ...exam, questions: safeQuestions };
    return success(res, { exam: safeExam });
  }

  // Teacher view: return full exam as-is
  return success(res, { exam });
});

// ── POST /api/exams ───────────────────────────────────────────────────────────
const createExam = asyncHandler(async (req, res) => {
  const { title, academicYear, maxScore, status, examDate, description, questions } = req.body;

  const exam = await Exam.create({
    title,
    academicYear,
    maxScore:    maxScore || 1,
    status:      status      || 'draft',
    examDate:    examDate    || null,
    description: description || null,
    questions:   questions   || [],
    createdBy:   req.user.userId,
  });

  return created(res, { exam }, 'تم إنشاء الامتحان بنجاح');
});

// ── PUT /api/exams/:id ────────────────────────────────────────────────────────
const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  if (exam.status === 'closed') {
    return error(res, 'لا يمكن تعديل امتحان مغلق', 400);
  }

  const fields = ['title', 'academicYear', 'maxScore', 'status', 'examDate', 'description', 'questions'];
  fields.forEach((f) => { if (req.body[f] !== undefined) exam[f] = req.body[f]; });

  await exam.save();
  return success(res, { exam }, 'تم تعديل الامتحان بنجاح');
});

// ── DELETE /api/exams/:id ─────────────────────────────────────────────────────
const deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  // Guard: don't delete if grades exist
  const gradeCount = await Grade.countDocuments({ exam: exam._id });
  if (gradeCount > 0) {
    return error(
      res,
      `لا يمكن حذف الامتحان لأنه يحتوي على ${gradeCount} درجة مسجلة`,
      400
    );
  }

  // Clean up submissions
  await ExamSubmission.deleteMany({ exam: exam._id });

  await exam.deleteOne();
  return success(res, {}, 'تم حذف الامتحان بنجاح');
});

// ── PATCH /api/exams/:id/status ───────────────────────────────────────────────
const changeStatus = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  const { status } = req.body;

  // Prevent reopening a closed exam
  if (exam.status === 'closed' && status !== 'closed') {
    return error(res, 'لا يمكن إعادة فتح امتحان مغلق', 400);
  }

  exam.status = status;
  await exam.save();

  const labels = { draft: 'مسودة', published: 'منشور', closed: 'مغلق' };
  return success(res, { exam }, `تم تغيير حالة الامتحان إلى: ${labels[status]}`);
});

// ── POST /api/exams/:id/submit ───────────────────────────────────────────────
const submitExam = asyncHandler(async (req, res) => {
  const studentId = req.user.userId;
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  if (exam.status !== 'published') {
    return error(res, 'هذا الامتحان غير متاح للحل حالياً', 400);
  }

  if (exam.academicYear !== req.user.academicYear) {
    return error(res, 'هذا الامتحان غير مخصص لصفك الدراسي', 403);
  }

  // Check if already submitted
  const existingGrade = await Grade.findOne({ student: studentId, exam: exam._id });
  if (existingGrade) {
    return error(res, 'لقد قمت بحل هذا الامتحان بالفعل', 400);
  }

  const { answers = [] } = req.body;
  let score = 0;
  const submissionAnswers = [];

  for (const question of exam.questions) {
    const studentAnsObj = answers.find((a) => a.questionId === question._id.toString());
    const selectedAnswer = studentAnsObj ? studentAnsObj.answer : '';
    
    // Compare answers case-insensitive & trimmed
    const isCorrect = selectedAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
    if (isCorrect) {
      score += question.points || 1;
    }

    submissionAnswers.push({
      questionId: question._id,
      selectedAnswer,
      isCorrect,
    });
  }

  // Save to Grade schema (so it shows up in global grades & rankings)
  await Grade.create({
    student: studentId,
    exam: exam._id,
    score: score,
    note: 'تصحيح تلقائي',
  });

  // Save detailed submission
  const submission = await ExamSubmission.create({
    student: studentId,
    exam: exam._id,
    score,
    answers: submissionAnswers,
  });

  return success(res, { score, maxScore: exam.maxScore, submission }, 'تم حل الامتحان وتصحيحه تلقائياً');
});

// ── POST /api/exams/:id/model-answer ─────────────────────────────────────────
const uploadModelAnswer = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');
  if (!req.file) return error(res, 'الرجاء رفع ملف نموذج الإجابة', 400);

  exam.modelAnswer = req.file.path; // Cloudinary URL
  await exam.save();

  return success(res, { modelAnswer: exam.modelAnswer }, 'تم رفع نموذج الإجابة بنجاح');
});

// ── DELETE /api/exams/:id/model-answer ───────────────────────────────────────
const deleteModelAnswer = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  exam.modelAnswer = null;
  await exam.save();

  return success(res, {}, 'تم حذف نموذج الإجابة بنجاح');
});

module.exports = {
  getExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
  changeStatus,
  submitExam,
  uploadModelAnswer,
  deleteModelAnswer,
};