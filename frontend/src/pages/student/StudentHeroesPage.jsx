import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Medal, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { heroesAPI } from '@/api/services';

export default function StudentHeroesPage() {
  const [heroes,  setHeroes]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    heroesAPI.getAll()
      .then(d => setHeroes(d.heroes||[]))
      .catch(() => setHeroes([
        { _id:'1', name:'محمد أحمد',  achievement:'حصل على المركز الأول على المحافظة', graduationYear:'2024' },
        { _id:'2', name:'سارة محمود', achievement:'قبول في كلية الطب جامعة القاهرة',   graduationYear:'2023' },
      ]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Helmet><title>أبطال مروا من هنا | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="text-center py-8">
          <Medal className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-3xl font-extrabold mb-2">أبطال مروا من هنا</h2>
          <p className="text-muted-foreground">طلاب تفوقوا وتركوا بصمتهم</p>
        </div>
        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {heroes.map(hero=>(
              <Card key={hero._id} className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5 text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-4">
                    <Medal className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-lg">{hero.name}</h3>
                  {hero.graduationYear && <p className="text-xs text-muted-foreground mt-0.5">دفعة {hero.graduationYear}</p>}
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{hero.achievement}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
