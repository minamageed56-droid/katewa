import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Timer, Send, Loader2, AlertCircle, ArrowRight, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { examsAPI } from '@/api/services';
import { toast } from 'sonner';

export default function ExamInterfacePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const examId = searchParams.get('id');

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState({}); // { questionId: selectedOption }
  const [timeLeft, setTimeLeft] = useState(1800); // 30 minutes default
  
  const autoSubmitRef = useRef(null);

  // Fetch exam questions
  useEffect(() => {
    if (!examId) {
      toast.error('لم يتم تحديد امتحان صالح');
      navigate('/student/exams');
      return;
    }

    setLoading(true);
    examsAPI.getOne(examId)
      .then(d => {
        if (d.submission) {
          toast.info('لقد قمت بحل هذا الامتحان بالفعل');
          navigate('/student/exams');
          return;
        }
        setExam(d.exam);
        // Default timer: 3 minutes per question (minimum 10 mins, max 60 mins)
        const duration = Math.min(Math.max((d.exam?.questions?.length || 5) * 3 * 60, 600), 3600);
        setTimeLeft(duration);
      })
      .catch((err) => {
        toast.error(err?.response?.data?.message || 'فشل تحميل أسئلة الامتحان');
        navigate('/student/exams');
      })
      .finally(() => setLoading(false));
  }, [examId, navigate]);

  // Countdown timer
  useEffect(() => {
    if (loading || !exam || submitting) return;

    if (timeLeft <= 0) {
      toast.warning('انتهى وقت الامتحان! يتم تسليم الإجابات تلقائياً...');
      autoSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, loading, exam, submitting]);

  const selectAnswer = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const autoSubmit = () => {
    if (autoSubmitRef.current) return; // prevent duplicate submits
    autoSubmitRef.current = true;
    performSubmit(true);
  };

  const handleSubmitClick = () => {
    const unansweredCount = exam.questions.length - Object.keys(answers).length;
    if (unansweredCount > 0) {
      if (!window.confirm(`لديك ${unansweredCount} سؤال بدون إجابة. هل تريد تسليم الامتحان على أي حال؟`)) {
        return;
      }
    } else {
      if (!window.confirm('هل أنت متأكد من رغبتك في تسليم الامتحان الآن؟')) {
        return;
      }
    }
    performSubmit(false);
  };

  const performSubmit = async (isAuto = false) => {
    setSubmitting(true);
    try {
      // Map answers to the format expected by the API
      const formattedAnswers = exam.questions.map(q => ({
        questionId: q._id,
        answer: answers[q._id] || ''
      }));

      const res = await examsAPI.submit(examId, formattedAnswers);
      toast.success(isAuto ? 'تم تسليم الامتحان تلقائياً بانتهاء الوقت' : 'تم تسليم الامتحان وتصحيحه بنجاح!');
      navigate('/student/exams');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'فشل تسليم الامتحان');
      autoSubmitRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-muted/10">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm font-semibold">جاري تحميل أسئلة الامتحان...</p>
      </div>
    );
  }

  if (!exam || !exam.questions || exam.questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-muted/10">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-muted-foreground text-sm font-semibold">عذراً، هذا الامتحان لا يحتوي على أسئلة</p>
        <Button onClick={() => navigate('/student/exams')} className="gap-2">
          <ArrowRight className="h-4 w-4" /> العودة للامتحانات
        </Button>
      </div>
    );
  }

  return (
    <>
      <Helmet><title>{exam.title} | منصة الطالب</title></Helmet>
      <div className="min-h-screen bg-muted/30 pb-20" dir="rtl">
        <header className="sticky top-0 bg-card border-b z-10 px-6 py-4 flex items-center justify-between shadow-sm">
          <div>
            <h1 className="font-bold text-lg md:text-xl text-primary">{exam.title}</h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">يتكون من {exam.questions.length} أسئلة • الإجابات مسجلة: {Object.keys(answers).length}</p>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold tabular-nums border text-sm md:text-base ${timeLeft < 120 ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' : 'bg-primary/10 text-primary border-primary/20'}`}>
            <Timer className="h-5 w-5" />
            {formatTime(timeLeft)}
          </div>
        </header>

        <main className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
          {exam.questions.map((q, idx) => (
            <Card key={q._id} className="border shadow-sm">
              <CardContent className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0 mt-0.5">{idx + 1}</div>
                  <h3 className="font-bold text-base md:text-lg leading-relaxed">{q.questionText}</h3>
                </div>

                {q.type === 'mcq' ? (
                  <RadioGroup value={answers[q._id] || ''} onValueChange={(val) => selectAnswer(q._id, val)} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {q.options.map((opt, oIdx) => (
                      <div 
                        key={oIdx} 
                        onClick={() => selectAnswer(q._id, opt)}
                        className={`flex items-center space-x-2 space-x-reverse border p-3 rounded-xl hover:bg-muted/50 cursor-pointer transition-colors ${answers[q._id] === opt ? 'border-primary bg-primary/[0.02] ring-1 ring-primary/20' : 'border-border'}`}
                      >
                        <RadioGroupItem value={opt} id={`q-${q._id}-o-${oIdx}`} onClick={(e) => e.stopPropagation()} />
                        <Label htmlFor={`q-${q._id}-o-${oIdx}`} className="cursor-pointer flex-1 py-1 font-medium pr-1 text-sm md:text-base">{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => selectAnswer(q._id, 'true')}
                      className={`flex items-center justify-center gap-2 border p-3 rounded-xl hover:bg-muted/50 font-bold transition-all text-sm md:text-base ${answers[q._id] === 'true' ? 'border-green-600 bg-green-500/[0.04] text-green-700 ring-1 ring-green-600/20' : 'border-border text-muted-foreground'}`}
                    >
                      صح
                    </button>
                    <button
                      type="button"
                      onClick={() => selectAnswer(q._id, 'false')}
                      className={`flex items-center justify-center gap-2 border p-3 rounded-xl hover:bg-muted/50 font-bold transition-all text-sm md:text-base ${answers[q._id] === 'false' ? 'border-red-600 bg-red-500/[0.04] text-red-700 ring-1 ring-red-600/20' : 'border-border text-muted-foreground'}`}
                    >
                      خطأ
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          <div className="flex justify-end pt-4">
            <Button size="lg" onClick={handleSubmitClick} disabled={submitting} className="gap-2 w-full sm:w-auto font-bold px-8 h-12 text-base">
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> جاري تسليم إجاباتك...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" /> تسليم الامتحان
                </>
              )}
            </Button>
          </div>
        </main>
      </div>
    </>
  );
}