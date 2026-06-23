import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Award, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { studentAPI } from '@/api/services';

export default function StudentGradesPage() {
  const [grades,  setGrades]  = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentAPI.grades()
      .then(d => { setGrades(d.grades||[]); setSummary(d.summary||{}); })
      .catch(() => {
        setGrades([
          { _id:'1', exam:{ title:'امتحان الوحدة الأولى', maxScore:50 }, score:45 },
          { _id:'2', exam:{ title:'امتحان نصف الترم', maxScore:100 }, score:88 },
        ]);
        setSummary({ totalScore:133, totalMax:150, percentage:89, examCount:2 });
      })
      .finally(() => setLoading(false));
  }, []);

  const getColor = (s,m) => { const p=(s/m)*100; return p>=90?'text-green-600':p>=70?'text-blue-600':p>=50?'text-yellow-600':'text-red-600'; };

  return (
    <>
      <Helmet><title>الدرجات | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
        <h2 className="text-2xl font-extrabold">درجاتي</h2>
        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Card><CardContent className="p-4 text-center"><p className="text-2xl font-black text-primary">{summary.totalScore||0}</p><p className="text-xs text-muted-foreground">إجمالي الدرجات</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className="text-2xl font-black">{summary.examCount||0}</p><p className="text-xs text-muted-foreground">عدد الامتحانات</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className={`text-2xl font-black ${summary.percentage>=70?'text-green-600':'text-red-600'}`}>{summary.percentage||0}%</p><p className="text-xs text-muted-foreground">النسبة</p></CardContent></Card>
            </div>
            {grades.length===0 ? (
              <div className="text-center py-16 bg-card border rounded-2xl border-dashed"><Award className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" /><p className="text-muted-foreground">لا توجد درجات بعد</p></div>
            ) : (
              <div className="space-y-3">
                {grades.map(g=>(
                  <Card key={g._id} className="border shadow-sm">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold">{g.exam?.title}</p>
                        {g.exam?.examDate && <p className="text-xs text-muted-foreground">{new Date(g.exam.examDate).toLocaleDateString('ar-EG')}</p>}
                      </div>
                      <div className="text-left">
                        <p className={`text-2xl font-black ${getColor(g.score, g.exam?.maxScore)}`}>{g.score}</p>
                        <p className="text-xs text-muted-foreground">من {g.exam?.maxScore}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
