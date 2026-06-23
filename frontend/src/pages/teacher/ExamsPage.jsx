import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Plus, Edit, Trash2, Globe, GlobeLock, FileText, Loader2, AlertCircle, X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge }  from '@/components/ui/badge';
import { Input }  from '@/components/ui/input';
import { Label }  from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { examsAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

const STATUS_LABELS = { draft: 'مسودة', published: 'منشور', closed: 'مغلق' };
const STATUS_COLORS = {
  draft:     'bg-muted text-muted-foreground',
  published: 'bg-green-100 text-green-700 border-green-200',
  closed:    'bg-red-100 text-red-700 border-red-200',
};

function ExamModal({ exam, onClose, onSaved }) {
  const isEdit = !!exam;
  const [form, setForm] = useState({
    title:        exam?.title        || '',
    academicYear: exam?.academicYear || '',
    maxScore:     exam?.maxScore     || 10,
    status:       exam?.status       || 'draft',
    description:  exam?.description  || '',
    questions:    exam?.questions    || [],
  });
  const [saving, setSaving] = useState(false);
  const [fileUploading, setFileUploading] = useState(false);
  const [modelAnswer, setModelAnswer] = useState(exam?.modelAnswer || null);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const calculatedMaxScore = form.questions.reduce((sum, q) => sum + Number(q.points || 1), 0) || Number(form.maxScore || 1);

  const handleSave = async () => {
    if (!form.title.trim() || !form.academicYear) {
      toast.error('العنوان والسنة الدراسية مطلوبان'); return;
    }
    
    // Validate questions
    for (let i = 0; i < form.questions.length; i++) {
      const q = form.questions[i];
      if (!q.questionText.trim()) {
        toast.error(`نص السؤال رقم ${i + 1} مطلوب`); return;
      }
      if (q.type === 'mcq') {
        const activeOpts = q.options.filter(o => o.trim() !== '');
        if (activeOpts.length < 2) {
          toast.error(`السؤال رقم ${i + 1} يجب أن يحتوي على خيارين على الأقل`); return;
        }
        if (!q.correctAnswer || !q.options.includes(q.correctAnswer)) {
          toast.error(`يرجى تحديد إجابة صحيحة للسؤال رقم ${i + 1}`); return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        maxScore: calculatedMaxScore,
      };
      if (isEdit) {
        await examsAPI.update(exam._id, payload);
        toast.success('تم تعديل الامتحان بنجاح');
      } else {
        await examsAPI.create(payload);
        toast.success('تم إنشاء الامتحان بنجاح');
      }
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'فشلت العملية');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setFileUploading(true);
    try {
      const res = await examsAPI.uploadModelAnswer(exam._id, formData);
      setModelAnswer(res.modelAnswer);
      toast.success('تم رفع نموذج الإجابة بنجاح');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'فشل رفع الملف');
    } finally {
      setFileUploading(false);
    }
  };

  const handleFileDelete = async () => {
    if (!window.confirm('هل تريد حذف نموذج الإجابة؟')) return;
    setFileUploading(true);
    try {
      await examsAPI.deleteModelAnswer(exam._id);
      setModelAnswer(null);
      toast.success('تم حذف نموذج الإجابة بنجاح');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'فشل حذف الملف');
    } finally {
      setFileUploading(false);
    }
  };

  const addQuestion = (type) => {
    const newQ = {
      type,
      questionText: '',
      options: type === 'mcq' ? ['أ', 'ب', 'ج', 'د'] : [],
      correctAnswer: type === 'mcq' ? 'أ' : 'true',
      points: 1
    };
    set('questions', [...form.questions, newQ]);
  };

  const removeQuestion = (idx) => {
    const list = [...form.questions];
    list.splice(idx, 1);
    set('questions', list);
  };

  const updateQuestion = (idx, key, val) => {
    const list = [...form.questions];
    list[idx] = { ...list[idx], [key]: val };
    set('questions', list);
  };

  const updateOption = (qIdx, optIdx, val) => {
    const list = [...form.questions];
    const question = { ...list[qIdx] };
    const options = [...question.options];
    options[optIdx] = val;
    question.options = options;
    
    if (question.correctAnswer === list[qIdx].options[optIdx]) {
      question.correctAnswer = val;
    }
    
    list[qIdx] = question;
    set('questions', list);
  };

  const addOption = (qIdx) => {
    const list = [...form.questions];
    const question = { ...list[qIdx] };
    question.options = [...question.options, `اختيار جديد ${question.options.length + 1}`];
    list[qIdx] = question;
    set('questions', list);
  };

  const removeOption = (qIdx, optIdx) => {
    const list = [...form.questions];
    const question = { ...list[qIdx] };
    if (question.options.length <= 2) {
      toast.error('يجب أن يحتوي السؤال على خيارين على الأقل');
      return;
    }
    const removedOpt = question.options[optIdx];
    question.options = question.options.filter((_, i) => i !== optIdx);
    
    if (question.correctAnswer === removedOpt) {
      question.correctAnswer = question.options[0];
    }
    
    list[qIdx] = question;
    set('questions', list);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b shrink-0">
          <h3 className="font-bold text-lg">{isEdit ? 'تعديل الامتحان' : 'إنشاء امتحان جديد'}</h3>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="space-y-1.5">
            <Label>عنوان الامتحان <span className="text-destructive">*</span></Label>
            <Input value={form.title} onChange={e => set('title', e.target.value)} placeholder="مثال: امتحان نصف الترم" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>السنة الدراسية <span className="text-destructive">*</span></Label>
              <Select value={form.academicYear} onValueChange={v => set('academicYear', v)}>
                <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                <SelectContent>{ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الدرجة الكاملة (تلقائية من الأسئلة)</Label>
              <Input type="number" min="1" value={calculatedMaxScore} disabled placeholder="مثال: 100" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>الحالة</Label>
            <Select value={form.status} onValueChange={v => set('status', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">مسودة</SelectItem>
                <SelectItem value="published">منشور</SelectItem>
                <SelectItem value="closed">مغلق</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>وصف (اختياري)</Label>
            <Input value={form.description} onChange={e => set('description', e.target.value)} placeholder="وصف الامتحان..." />
          </div>

          {/* Model Answer Uploader */}
          {isEdit && (
            <div className="space-y-2 pt-4 border-t">
              <Label>نموذج الإجابة (Image / PDF)</Label>
              {modelAnswer ? (
                <div className="flex items-center justify-between p-3 border rounded-xl bg-green-50/30">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="h-5 w-5 text-green-600 shrink-0" />
                    <a href={modelAnswer} target="_blank" rel="noreferrer" className="text-xs text-primary underline truncate hover:text-primary/80">عرض نموذج الإجابة المرفوع</a>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleFileDelete} disabled={fileUploading} className="text-destructive h-8 w-8 p-0 hover:bg-destructive/10">
                    {fileUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} disabled={fileUploading} className="text-xs file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:px-2 file:py-1 cursor-pointer" />
                  {fileUploading && <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />}
                </div>
              )}
            </div>
          )}

          {/* Questions Editor Section */}
          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-base font-bold">أسئلة الامتحان ({form.questions.length})</Label>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => addQuestion('mcq')} className="text-xs gap-1.5 h-8">
                  <Plus className="h-3.5 w-3.5" /> MCQ
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => addQuestion('true_false')} className="text-xs gap-1.5 h-8">
                  <Plus className="h-3.5 w-3.5" /> صح / خطأ
                </Button>
              </div>
            </div>

            {form.questions.length === 0 ? (
              <div className="text-center py-8 border border-dashed rounded-xl bg-muted/20">
                <p className="text-sm text-muted-foreground">لا توجد أسئلة مضافة بعد. أضف أسئلة MCQ أو صح/خطأ.</p>
              </div>
            ) : (
              <div className="space-y-4 pr-1">
                {form.questions.map((q, qIdx) => (
                  <div key={qIdx} className="p-4 border rounded-xl bg-muted/10 space-y-3 relative border-border/80">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-primary">سؤال {qIdx + 1} — {q.type === 'mcq' ? 'اختيار من متعدد' : 'صح أو خطأ'}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeQuestion(qIdx)} className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="space-y-1">
                      <Label className="text-xs">نص السؤال</Label>
                      <Input value={q.questionText} onChange={e => updateQuestion(qIdx, 'questionText', e.target.value)} placeholder="مثال: عاصمة مصر هي مدينة..." />
                    </div>

                    {q.type === 'mcq' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">خيارات الإجابة</Label>
                          <Button type="button" variant="ghost" size="sm" onClick={() => addOption(qIdx)} className="h-6 text-xs text-primary px-1 hover:bg-primary/10 gap-0.5">
                            <Plus className="h-3 w-3" /> إضافة اختيار
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1">
                              <Input value={opt} onChange={e => updateOption(qIdx, optIdx, e.target.value)} placeholder={`اختيار ${optIdx + 1}`} className="h-8 text-xs" />
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeOption(qIdx, optIdx)} className="h-8 w-8 p-0 text-destructive">
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">الإجابة الصحيحة</Label>
                        {q.type === 'mcq' ? (
                          <Select value={q.correctAnswer} onValueChange={val => updateQuestion(qIdx, 'correctAnswer', val)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="اختر الإجابة" /></SelectTrigger>
                            <SelectContent>
                              {q.options.map((opt, oIdx) => (
                                <SelectItem key={oIdx} value={opt} disabled={!opt.trim()}>{opt || `(اختيار فارغ ${oIdx + 1})`}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Select value={q.correctAnswer} onValueChange={val => updateQuestion(qIdx, 'correctAnswer', val)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="true">صح</SelectItem>
                              <SelectItem value="false">خطأ</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">الدرجة</Label>
                        <Input type="number" min="1" value={q.points || 1} onChange={e => updateQuestion(qIdx, 'points', Number(e.target.value))} className="h-8 text-xs" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t shrink-0">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>إلغاء</Button>
          <Button className="flex-1 gap-2" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'جاري الحفظ...' : 'حفظ'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ExamsPage() {
  const [exams,    setExams]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [yearFilter, setYearFilter] = useState('');
  const [modal,    setModal]    = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const d = await examsAPI.getAll(yearFilter ? { year: yearFilter } : {});
      setExams(d.exams || []);
    } catch { setError('فشل تحميل الامتحانات'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [yearFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('هل تريد حذف هذا الامتحان؟')) return;
    try { await examsAPI.remove(id); toast.success('تم الحذف'); load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل الحذف'); }
  };

  const handleStatusToggle = async (exam) => {
    const next = exam.status === 'draft' ? 'published' : exam.status === 'published' ? 'closed' : 'closed';
    if (exam.status === 'closed') { toast.error('لا يمكن إعادة فتح امتحان مغلق'); return; }
    try { await examsAPI.changeStatus(exam._id, next); toast.success(`تم تغيير الحالة إلى ${STATUS_LABELS[next]}`); load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل تغيير الحالة'); }
  };

  return (
    <>
      <Helmet><title>الامتحانات | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold mb-1">الامتحانات</h2>
            <p className="text-muted-foreground text-sm">{loading ? '...' : `${exams.length} امتحان`}</p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="h-10 w-full sm:w-48"><SelectValue placeholder="كل السنوات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">كل السنوات</SelectItem>
                {ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button className="gap-2 shrink-0" onClick={() => setModal('new')}>
              <Plus className="h-4 w-4" /> إنشاء امتحان
            </Button>
          </div>
        </div>

        {loading && <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
        {error   && <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive flex gap-2"><AlertCircle className="h-5 w-5" />{error}</div>}

        {!loading && !error && exams.length === 0 && (
          <div className="text-center py-20 bg-card border rounded-2xl border-dashed">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-bold">لا توجد امتحانات</h3>
          </div>
        )}

        {!loading && !error && (
          <div className="grid gap-4">
            {exams.map(exam => (
              <Card key={exam._id} className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-lg font-bold">{exam.title}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[exam.status]}`}>
                        {STATUS_LABELS[exam.status]}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span>{ACADEMIC_YEARS.find(y => y.value === exam.academicYear)?.label}</span>
                      <span>الدرجة الكاملة: {exam.maxScore}</span>
                      {exam.gradesEntered > 0 && <span className="text-primary">درجات مُدخلة: {exam.gradesEntered}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {exam.status !== 'closed' && (
                      <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs" onClick={() => handleStatusToggle(exam)}>
                        {exam.status === 'draft' ? <><Globe className="h-3.5 w-3.5" /> نشر</> : <><GlobeLock className="h-3.5 w-3.5" /> إغلاق</>}
                      </Button>
                    )}
                    <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs hover:text-primary" onClick={() => setModal({ exam })}>
                      <Edit className="h-3.5 w-3.5" /> تعديل
                    </Button>
                    <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs hover:text-destructive hover:border-destructive/30" onClick={() => handleDelete(exam._id)}>
                      <Trash2 className="h-3.5 w-3.5" /> حذف
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {modal === 'new'  && <ExamModal onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal?.exam      && <ExamModal exam={modal.exam} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
    </>
  );
}
