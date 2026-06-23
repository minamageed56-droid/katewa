import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Award, Save, Edit2, Check, X, Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Badge }  from '@/components/ui/badge';
import { examsAPI, gradesAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

export default function GradesPage() {
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [exams,   setExams]   = useState([]);
  const [sheet,   setSheet]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [editing, setEditing] = useState({});
  const [tempVal, setTempVal] = useState({});

  useEffect(() => {
    if (!selectedYear) { setExams([]); setSelectedExam(''); return; }
    examsAPI.getAll({ year: selectedYear, status: 'published' })
      .then(d => setExams(d.exams || []))
      .catch(() => toast.error('فشل تحميل الامتحانات'));
  }, [selectedYear]);

  useEffect(() => {
    if (!selectedExam) { setSheet([]); return; }
    setLoading(true);
    gradesAPI.getExamSheet(selectedExam)
      .then(d => setSheet(d.sheet || []))
      .catch(() => toast.error('فشل تحميل الكشف'))
      .finally(() => setLoading(false));
  }, [selectedExam]);

  const exam = exams.find(e => e._id === selectedExam);

  const startEdit = (studentId, currentScore) => {
    setEditing(p => ({ ...p, [studentId]: true }));
    setTempVal(p => ({ ...p, [studentId]: currentScore ?? '' }));
  };
  const cancelEdit = (studentId) => setEditing(p => ({ ...p, [studentId]: false }));

  const saveGrade = async (studentId) => {
    const score = Number(tempVal[studentId]);
    if (isNaN(score) || score < 0 || score > exam.maxScore) {
      toast.error(`الدرجة يجب أن تكون بين 0 و ${exam.maxScore}`); return;
    }
    try {
      await gradesAPI.enter({ studentId, examId: selectedExam, score });
      setSheet(prev => prev.map(r =>
        r.student._id === studentId ? { ...r, score, entered: true } : r
      ));
      setEditing(p => ({ ...p, [studentId]: false }));
      toast.success('تم حفظ الدرجة');
    } catch (err) { toast.error(err?.response?.data?.message || 'فشل الحفظ'); }
  };

  const handleBulkSave = async () => {
    const grades = sheet
      .filter(r => r.score !== null && r.score !== undefined)
      .map(r => ({ studentId: r.student._id, score: r.score }));
    if (!grades.length) { toast.error('لا توجد درجات للحفظ'); return; }
    setSaving(true);
    try {
      await gradesAPI.bulkEnter({ examId: selectedExam, grades });
      toast.success(`تم حفظ ${grades.length} درجة`);
    } catch (err) { toast.error(err?.response?.data?.message || 'فشل الحفظ'); }
    finally { setSaving(false); }
  };

  const getColor = (score, max) => {
    const p = (score / max) * 100;
    if (p >= 90) return 'text-green-600';
    if (p >= 70) return 'text-blue-600';
    if (p >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const enteredCount = sheet.filter(r => r.entered).length;

  return (
    <>
      <Helmet><title>الدرجات | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <h2 className="text-2xl font-extrabold">إدخال الدرجات</h2>

        <Card className="border shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold">١. السنة الدراسية</label>
                <Select value={selectedYear} onValueChange={v => { setSelectedYear(v); setSelectedExam(''); }}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="اختر السنة..." /></SelectTrigger>
                  <SelectContent>{ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">٢. الامتحان</label>
                <Select value={selectedExam} onValueChange={setSelectedExam} disabled={!selectedYear || !exams.length}>
                  <SelectTrigger className="h-11 disabled:opacity-50"><SelectValue placeholder={!selectedYear ? 'اختر السنة أولاً' : exams.length ? 'اختر الامتحان...' : 'لا توجد امتحانات منشورة'} /></SelectTrigger>
                  <SelectContent>{exams.map(e => <SelectItem key={e._id} value={e._id}>{e.title} (من {e.maxScore})</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {!selectedExam && (
          <div className="text-center p-12 bg-card border rounded-2xl border-dashed">
            <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-bold">اختر السنة والامتحان</h3>
          </div>
        )}

        {loading && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}

        {!loading && selectedExam && sheet.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">{exam?.title}</h3>
                <p className="text-sm text-muted-foreground">من {exam?.maxScore} — تم إدخال {enteredCount} من {sheet.length}</p>
              </div>
              <Button size="sm" className="gap-2" onClick={handleBulkSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ الكشف
              </Button>
            </div>

            <Card className="border shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">اسم الطالب</th>
                      <th className="px-4 py-3 font-semibold">الكود</th>
                      <th className="px-4 py-3 font-semibold text-center">الدرجة / {exam?.maxScore}</th>
                      <th className="px-4 py-3 font-semibold text-center">تعديل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sheet.map((row, idx) => {
                      const isEd = editing[row.student._id];
                      return (
                        <tr key={row.student._id} className="hover:bg-muted/20">
                          <td className="px-4 py-3 text-muted-foreground">{idx + 1}</td>
                          <td className="px-4 py-3 font-semibold">{row.student.name}</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.student.codePlain}</td>
                          <td className="px-4 py-3 text-center">
                            {isEd ? (
                              <Input type="number" min={0} max={exam?.maxScore}
                                value={tempVal[row.student._id]} autoFocus
                                onChange={e => setTempVal(p => ({ ...p, [row.student._id]: e.target.value }))}
                                onKeyDown={e => e.key === 'Enter' && saveGrade(row.student._id)}
                                className="h-8 w-24 text-center mx-auto" />
                            ) : (
                              <span className={`font-bold text-base ${row.score !== null && row.score !== undefined ? getColor(row.score, exam?.maxScore) : 'text-muted-foreground'}`}>
                                {row.score !== null && row.score !== undefined ? row.score : '—'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isEd ? (
                              <div className="flex justify-center gap-1">
                                <Button size="sm" className="h-7 w-7 p-0 bg-green-600 hover:bg-green-700" onClick={() => saveGrade(row.student._id)}><Check className="h-3.5 w-3.5" /></Button>
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 hover:text-destructive" onClick={() => cancelEdit(row.student._id)}><X className="h-3.5 w-3.5" /></Button>
                              </div>
                            ) : (
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 hover:text-primary" onClick={() => startEdit(row.student._id, row.score)}><Edit2 className="h-3.5 w-3.5" /></Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
