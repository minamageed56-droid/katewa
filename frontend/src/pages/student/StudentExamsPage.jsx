import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { FileText, Loader2, CheckCircle2, AlertCircle, Play, Eye, Download, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { examsAPI } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const STATUS_LABELS = { draft: 'مسودة', published: 'منشور', closed: 'مغلق' };

// ── Review Submission Modal ──────────────────────────────────────────────────
function ReviewModal({ examId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examsAPI.getOne(examId)
      .then(d => setData(d))
      .catch(() => toast.error('فشل تحميل مراجعة الامتحان'))
      .finally(() => setLoading(false));
  }, [examId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b shrink-0">
          <div>
            <h3 className="font-bold text-lg">مراجعة إجابات: {data?.exam?.title}</h3>
            {data && <p className="text-xs text-muted-foreground mt-0.5">درجتك: {data.submission?.score} من {data.exam?.maxScore}</p>}
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : !data?.submission ? (
            <p className="text-center text-muted-foreground text-sm py-10">لم يتم العثور على حلول مسجلة</p>
          ) : (
            <div className="space-y-4" dir="rtl">
              {data.exam.questions.map((q, idx) => {
                const subAns = data.submission.answers.find(a => a.questionId === q._id);
                const selected = subAns ? subAns.selectedAnswer : '(بدون إجابة)';
                const isCorrect = subAns ? subAns.isCorrect : false;
                
                return (
                  <div key={q._id} className={`p-4 border rounded-xl space-y-2 ${isCorrect ? 'bg-green-50/20 border-green-200' : 'bg-red-50/20 border-red-200'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm">{idx + 1}. {q.questionText}</h4>
                      <Badge className="text-xs shrink-0" variant={isCorrect ? 'default' : 'destructive'}>
                        {isCorrect ? `+${q.points || 1} درجة` : '0 درجة'}
                      </Badge>
                    </div>

                    {q.type === 'mcq' && (
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = opt === selected;
                          const isAnswer = opt === q.correctAnswer;
                          let optClass = "p-2 border rounded-lg ";
                          if (isAnswer) optClass += "bg-green-100/60 border-green-400 font-semibold text-green-700";
                          else if (isSelected && !isCorrect) optClass += "bg-red-100/60 border-red-400 font-semibold text-red-700";
                          else optClass += "bg-background border-border text-muted-foreground";

                          return (
                            <div key={oIdx} className={optClass}>
                              {opt} {isSelected && ' (إجابتك)'} {isAnswer && ' (الإجابة الصحيحة)'}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.type === 'true_false' && (
                      <div className="flex gap-2 text-xs pt-1">
                        <div className={`p-2 border rounded-lg flex-1 text-center ${q.correctAnswer === 'true' ? 'bg-green-100/60 border-green-400 text-green-700 font-bold' : selected === 'true' ? 'bg-red-100/60 border-red-400 text-red-700 font-bold' : 'bg-background text-muted-foreground'}`}>
                          صح {selected === 'true' && ' (إجابتك)'} {q.correctAnswer === 'true' && ' (الصحيحة)'}
                        </div>
                        <div className={`p-2 border rounded-lg flex-1 text-center ${q.correctAnswer === 'false' ? 'bg-green-100/60 border-green-400 text-green-700 font-bold' : selected === 'false' ? 'bg-red-100/60 border-red-400 text-red-700 font-bold' : 'bg-background text-muted-foreground'}`}>
                          خطأ {selected === 'false' && ' (إجابتك)'} {q.correctAnswer === 'false' && ' (الصحيحة)'}
                        </div>
                      </div>
                    )}

                    <div className="text-xs pt-2 flex items-center justify-between border-t border-dashed">
                      <span className={isCorrect ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {isCorrect ? '✓ إجابة صحيحة' : '✗ إجابة خاطئة'}
                      </span>
                      {q.type === 'mcq' && !isCorrect && (
                        <span className="text-muted-foreground">الإجابة الصحيحة: {q.correctAnswer}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentExamsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams,   setExams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewId, setReviewId] = useState(null);

  const load = () => {
    setLoading(true);
    examsAPI.getAll()
      .then(d => setExams(d.exams || []))
      .catch(() => toast.error('فشل تحميل قائمة الامتحانات'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user]);

  return (
    <>
      <Helmet><title>الامتحانات | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-6" dir="rtl">
        <h2 className="text-2xl font-extrabold">الامتحانات</h2>
        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          exams.length === 0 ? (
            <div className="text-center py-16 bg-card border rounded-2xl border-dashed">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-muted-foreground">لا توجد امتحانات متاحة حالياً لصفك الدراسي</p>
            </div>
          ) : (
            <div className="space-y-3">
              {exams.map(exam => (
                <Card key={exam._id} className={`border shadow-sm hover:shadow-md transition-shadow ${exam.solved ? 'border-green-400/30 bg-green-500/[0.02]' : ''}`}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-bold text-base">{exam.title}</h3>
                        <Badge className={`text-xs ${exam.solved ? 'bg-green-100 text-green-700 hover:bg-green-100' : 'bg-primary/10 text-primary hover:bg-primary/10'}`} variant="outline">
                          {exam.solved ? 'تم الحل ✓' : 'لم يتم الحل'}
                        </Badge>
                      </div>
                      {exam.examDate && <p className="text-xs text-muted-foreground">📅 {new Date(exam.examDate).toLocaleDateString('ar-EG')}</p>}
                      {exam.description && <p className="text-xs text-muted-foreground leading-relaxed max-w-md">{exam.description}</p>}
                    </div>
                    
                    <div className="flex items-center gap-4 justify-between sm:justify-end">
                      <div className="text-center shrink-0">
                        {exam.solved ? (
                          <>
                            <p className="text-2xl font-black text-green-600">{exam.studentScore}</p>
                            <p className="text-xs text-muted-foreground">من {exam.maxScore}</p>
                          </>
                        ) : (
                          <>
                            <p className="text-2xl font-black text-primary">{exam.maxScore}</p>
                            <p className="text-xs text-muted-foreground">درجة</p>
                          </>
                        )}
                      </div>

                      <div className="flex gap-2 shrink-0">
                        {exam.solved ? (
                          <>
                            <Button size="sm" variant="outline" className="gap-1 text-xs h-9" onClick={() => setReviewId(exam._id)}>
                              <Eye className="h-3.5 w-3.5" /> مراجعة الحل
                            </Button>
                            {exam.modelAnswer && (
                              <Button size="sm" variant="outline" className="gap-1 text-xs text-green-700 border-green-300 hover:bg-green-50 h-9 font-medium" asChild>
                                <a href={exam.modelAnswer} target="_blank" rel="noreferrer">
                                  <Download className="h-3.5 w-3.5" /> نموذج الإجابة
                                </a>
                              </Button>
                            )}
                          </>
                        ) : (
                          <Button size="sm" className="gap-1.5 text-xs h-9 px-4 font-bold" onClick={() => navigate(`/student/exam-interface?id=${exam._id}`)}>
                            <Play className="h-3.5 w-3.5" /> حل الآن
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        )}
      </div>

      {reviewId && <ReviewModal examId={reviewId} onClose={() => setReviewId(null)} />}
    </>
  );
}
