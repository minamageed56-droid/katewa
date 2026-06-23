// src/controllers/grade.controller.js

const mongoose = require('mongoose');
const Grade    = require('../models/Grade');
const Exam     = require('../models/Exam');
const User     = require('../models/User');
const { success, created, notFound, error } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/error.middleware');

// ── GET /api/grades?exam= ─────────────────────────────────────────────────────
// Full grade sheet for an exam — all students in the exam's year.
const getExamGrades = asyncHandler(async (req, res) => {
  const { exam: examId } = req.query;
  if (!examId) return error(res, 'معرف الامتحان مطلوب', 400);

  const exam = await Exam.findById(examId).lean();
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  // All students in the same academic year
  const students = await User
    .find({ role: 'student', academicYear: exam.academicYear, isActive: true })
    .select('_id name codePlain group')
    .populate('group', 'name')
    .sort({ name: 1 })
    .lean();

  // Existing grades for this exam
  const grades = await Grade
    .find({ exam: examId })
    .select('student score note correctedBy createdAt')
    .lean();

  const gradeMap = {};
  grades.forEach((g) => { gradeMap[g.student.toString()] = g; });

  // Merge: every student shows their grade or null
  const sheet = students.map((s) => {
    const g = gradeMap[s._id.toString()];
    return {
      student:   s,
      gradeId:   g?._id   || null,
      score:     g?.score  ?? null,
      note:      g?.note   || null,
      entered:   !!g,
    };
  });

  const entered   = sheet.filter((r) => r.entered).length;
  const avgScore  = entered > 0
    ? (sheet.filter((r) => r.entered).reduce((s, r) => s + r.score, 0) / entered).toFixed(1)
    : 0;
  const highest   = entered > 0 ? Math.max(...sheet.filter((r) => r.entered).map((r) => r.score)) : 0;
  const lowest    = entered > 0 ? Math.min(...sheet.filter((r) => r.entered).map((r) => r.score)) : 0;

  return success(res, {
    exam,
    sheet,
    summary: {
      total:   students.length,
      entered,
      pending: students.length - entered,
      avgScore: Number(avgScore),
      highest,
      lowest,
    },
  });
});

// ── POST /api/grades ──────────────────────────────────────────────────────────
// Enter or update a single grade (upsert).
const enterGrade = asyncHandler(async (req, res) => {
  const { studentId, examId, score, note } = req.body;
  const teacherId = req.user.userId;

  const [student, exam] = await Promise.all([
    User.findOne({ _id: studentId, role: 'student' }).lean(),
    Exam.findById(examId).lean(),
  ]);

  if (!student) return notFound(res, 'الطالب غير موجود');
  if (!exam)    return notFound(res, 'الامتحان غير موجود');

  if (exam.status === 'closed') {
    return error(res, 'لا يمكن إدخال درجات لامتحان مغلق', 400);
  }
  if (score > exam.maxScore) {
    return error(res, `الدرجة (${score}) أكبر من الدرجة الكاملة (${exam.maxScore})`, 400);
  }

  const grade = await Grade.findOneAndUpdate(
    { student: studentId, exam: examId },
    {
      $set: {
        score,
        note:        note || null,
        correctedBy: teacherId,
      },
    },
    { upsert: true, new: true, runValidators: false }
  );

  return success(res, { grade }, 'تم حفظ الدرجة بنجاح');
});

// ── POST /api/grades/bulk ─────────────────────────────────────────────────────
// Bulk upsert grades for an entire exam — one request for the whole sheet.
const bulkEnterGrades = asyncHandler(async (req, res) => {
  const { examId, grades } = req.body;
  const teacherId = req.user.userId;

  const exam = await Exam.findById(examId).lean();
  if (!exam) return notFound(res, 'الامتحان غير موجود');

  if (exam.status === 'closed') {
    return error(res, 'لا يمكن إدخال درجات لامتحان مغلق', 400);
  }

  // Validate all scores within range
  const invalid = grades.filter((g) => g.score > exam.maxScore);
  if (invalid.length > 0) {
    return error(
      res,
      `${invalid.length} درجة تتجاوز الدرجة الكاملة (${exam.maxScore})`,
      400
    );
  }

  const ops = grades.map(({ studentId, score, note }) => ({
    updateOne: {
      filter: { student: studentId, exam: examId },
      update: {
        $set: {
          score,
          note:        note || null,
          correctedBy: teacherId,
        },
      },
      upsert: true,
    },
  }));

  const result = await Grade.bulkWrite(ops, { ordered: false });

  return success(res, {
    examId,
    submitted: grades.length,
    inserted:  result.upsertedCount,
    updated:   result.modifiedCount,
  }, `تم حفظ ${grades.length} درجة بنجاح`);
});

// ── PUT /api/grades/:id ───────────────────────────────────────────────────────
const updateGrade = asyncHandler(async (req, res) => {
  const { score, note } = req.body;

  const grade = await Grade.findById(req.params.id).populate('exam', 'maxScore status');
  if (!grade) return notFound(res, 'الدرجة غير موجودة');

  if (grade.exam?.status === 'closed') {
    return error(res, 'لا يمكن تعديل درجات امتحان مغلق', 400);
  }
  if (score > grade.exam?.maxScore) {
    return error(res, `الدرجة (${score}) أكبر من الدرجة الكاملة (${grade.exam.maxScore})`, 400);
  }

  grade.score        = score;
  grade.note         = note || null;
  grade.correctedBy  = req.user.userId;
  await grade.save();

  return success(res, { grade }, 'تم تعديل الدرجة بنجاح');
});

// ── GET /api/grades/student/:studentId ───────────────────────────────────────
// All grades for a student across all exams.
const getStudentGrades = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.studentId, role: 'student' }).lean();
  if (!student) return notFound(res, 'الطالب غير موجود');

  const grades = await Grade
    .find({ student: req.params.studentId })
    .populate('exam', 'title maxScore examDate academicYear status')
    .sort({ createdAt: -1 })
    .lean();

  const totalScore = grades.reduce((s, g) => s + g.score, 0);
  const totalMax   = grades.reduce((s, g) => s + (g.exam?.maxScore || 0), 0);

  return success(res, {
    student: { _id: student._id, name: student.name, academicYear: student.academicYear },
    grades,
    summary: {
      examCount:  grades.length,
      totalScore,
      totalMax,
      percentage: totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0,
    },
  });
});

// ── GET /api/grades/rankings?year= ────────────────────────────────────────────
// Ranks students in an academic year by total score — descending.
const getRankings = asyncHandler(async (req, res) => {
  const { year } = req.query;
  if (!year) return error(res, 'السنة الدراسية مطلوبة', 400);

  const rankings = await Grade.aggregate([
    // Join with exams to filter by academicYear
    {
      $lookup: {
        from:         'exams',
        localField:   'exam',
        foreignField: '_id',
        as:           'examData',
      },
    },
    { $unwind: '$examData' },
    { $match: { 'examData.academicYear': year, 'examData.status': { $ne: 'draft' } } },

    // Join with users to get student info
    {
      $lookup: {
        from:         'users',
        localField:   'student',
        foreignField: '_id',
        as:           'studentData',
        pipeline:     [
          { $match: { role: 'student', isActive: true } },
          { $project: { name: 1, codePlain: 1, group: 1, avatar: 1 } },
        ],
      },
    },
    { $unwind: '$studentData' },

    // Group by student, sum total score
    {
      $group: {
        _id:        '$student',
        student:    { $first: '$studentData' },
        totalScore: { $sum: '$score' },
        totalMax:   { $sum: '$examData.maxScore' },
        examCount:  { $sum: 1 },
      },
    },

    // Sort descending
    { $sort: { totalScore: -1 } },

    // Add rank field
    {
      $setWindowFields: {
        sortBy: { totalScore: -1 },
        output: {
          rank: { $rank: {} },
        },
      },
    },

    {
      $project: {
        _id:        0,
        rank:       1,
        student:    1,
        totalScore: 1,
        totalMax:   1,
        examCount:  1,
        percentage: {
          $cond: [
            { $gt: ['$totalMax', 0] },
            { $round: [{ $multiply: [{ $divide: ['$totalScore', '$totalMax'] }, 100] }, 1] },
            0,
          ],
        },
      },
    },
  ]);

  // Populate group names
  await User.populate(rankings, { path: 'student.group', select: 'name' });

  return success(res, {
    year,
    total: rankings.length,
    rankings,
  });
});

module.exports = {
  getExamGrades,
  enterGrade,
  bulkEnterGrades,
  updateGrade,
  getStudentGrades,
  getRankings,
};