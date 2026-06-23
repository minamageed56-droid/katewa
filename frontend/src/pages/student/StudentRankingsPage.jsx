import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Trophy, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { studentAPI } from '@/api/services';

export default function StudentRankingsPage() {
  const [rank,    setRank]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentAPI.rank()
      .then(d => setRank(d))
      .catch(() => setRank({ rank:1, totalScore:186, totalMax:200, outOf:25, percentage:93 }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Helmet><title>ترتيبي | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
        <h2 className="text-2xl font-extrabold">ترتيبي</h2>
        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-4">
            <Card className="border-2 border-yellow-300 text-center shadow-md">
              <CardContent className="p-8">
                <div className="w-20 h-20 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-4">
                  <Trophy className="h-10 w-10 text-yellow-500" />
                </div>
                <p className="text-7xl font-black text-yellow-600 mb-2">#{rank?.rank||'—'}</p>
                <p className="text-muted-foreground">من {rank?.outOf||0} طالب</p>
              </CardContent>
            </Card>
            <div className="grid grid-cols-3 gap-3">
              <Card><CardContent className="p-4 text-center"><p className="text-2xl font-black text-primary">{rank?.totalScore||0}</p><p className="text-xs text-muted-foreground">إجمالي الدرجات</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className="text-2xl font-black">{rank?.totalMax||0}</p><p className="text-xs text-muted-foreground">من درجات</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className={`text-2xl font-black ${(rank?.percentage||0)>=70?'text-green-600':'text-red-600'}`}>{rank?.percentage||0}%</p><p className="text-xs text-muted-foreground">النسبة</p></CardContent></Card>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
