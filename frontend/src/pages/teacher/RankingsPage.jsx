import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Trophy, Medal, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { gradesAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

function RankIcon({ rank }) {
  if (rank === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
  if (rank === 2) return <Medal className="h-6 w-6 text-slate-400" />;
  if (rank === 3) return <Medal className="h-6 w-6 text-orange-400" />;
  return <span className="text-lg font-bold text-muted-foreground">{rank}</span>;
}

export default function RankingsPage() {
  const [selectedYear, setSelectedYear] = useState('');
  const [rankings,     setRankings]     = useState([]);
  const [loading,      setLoading]      = useState(false);

  useEffect(() => {
    if (!selectedYear) { setRankings([]); return; }
    setLoading(true);
    gradesAPI.getRankings(selectedYear)
      .then(d => setRankings(d.rankings || []))
      .catch(() => toast.error('فشل تحميل الترتيب'))
      .finally(() => setLoading(false));
  }, [selectedYear]);

  const top3 = rankings.slice(0, 3);

  return (
    <>
      <Helmet><title>ترتيب الطلاب | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold mb-1">ترتيب الطلاب</h2>
            <p className="text-muted-foreground text-sm">الترتيب حسب إجمالي الدرجات</p>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-full sm:w-60 h-11"><SelectValue placeholder="اختر المرحلة..." /></SelectTrigger>
            <SelectContent>{ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {!selectedYear && (
          <div className="text-center p-16 bg-card border rounded-2xl border-dashed">
            <Trophy className="h-14 w-14 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-bold">اختر المرحلة الدراسية</h3>
          </div>
        )}

        {loading && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}

        {!loading && selectedYear && rankings.length === 0 && (
          <div className="text-center py-16 bg-card border rounded-2xl border-dashed">
            <p className="text-muted-foreground">لا توجد درجات مسجلة لهذه المرحلة بعد</p>
          </div>
        )}

        {!loading && rankings.length > 0 && (
          <div className="space-y-4">
            {/* Podium */}
            {top3.length >= 3 && (
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[1, 0, 2].map(i => (
                  <Card key={i} className={`text-center overflow-hidden ${i === 0 ? 'border-2 border-yellow-300 shadow-md' : i === 1 ? 'border-2 border-slate-200 mt-6' : 'border-2 border-orange-200 mt-6'}`}>
                    <CardContent className="p-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${i === 0 ? 'bg-yellow-100' : i === 1 ? 'bg-slate-100' : 'bg-orange-100'}`}>
                        <RankIcon rank={top3[i]?.rank} />
                      </div>
                      <p className="font-bold text-sm leading-tight">{top3[i]?.student?.name}</p>
                      <p className={`text-2xl font-black mt-1 ${i === 0 ? 'text-yellow-600' : i === 1 ? 'text-slate-500' : 'text-orange-500'}`}>{top3[i]?.totalScore}</p>
                      <p className="text-xs text-muted-foreground">درجة</p>
                    </CardContent>
                    <div className={`py-1.5 text-xs font-bold ${i === 0 ? 'bg-yellow-100 text-yellow-700' : i === 1 ? 'bg-slate-100 text-slate-600' : 'bg-orange-100 text-orange-700'}`}>
                      {i === 0 ? '🏆 الأول' : i === 1 ? 'الثاني' : 'الثالث'}
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Full list */}
            <div className="space-y-3">
              {rankings.map((entry) => (
                <Card key={entry.student?._id} className="border shadow-sm">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                      entry.rank === 1 ? 'bg-yellow-100' : entry.rank === 2 ? 'bg-slate-100' : entry.rank === 3 ? 'bg-orange-100' : 'bg-muted'
                    }`}>
                      <RankIcon rank={entry.rank} />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{entry.student?.name}</p>
                      <p className="text-xs text-muted-foreground">{entry.examCount} امتحان • {entry.percentage}%</p>
                    </div>
                    <div className="text-left">
                      <p className={`font-black text-xl ${entry.rank <= 3 ? 'text-primary' : ''}`}>{entry.totalScore}</p>
                      <p className="text-xs text-muted-foreground">من {entry.totalMax}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
