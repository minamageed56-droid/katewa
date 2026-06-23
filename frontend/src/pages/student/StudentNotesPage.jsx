import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Bell, Lock, Megaphone, StickyNote, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { studentAPI } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const YEAR_LABELS = {
  'first-prep':'الصف الأول الإعدادي','second-prep':'الصف الثاني الإعدادي',
  'third-prep':'الصف الثالث الإعدادي','first-sec':'الصف الأول الثانوي','second-sec':'الصف الثاني الثانوي',
};

export default function StudentNotesPage() {
  const { user } = useAuth();
  const [generalNotes, setGeneralNotes] = useState([]);
  const [privateNotes, setPrivateNotes] = useState([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    studentAPI.notes()
      .then(d => { setGeneralNotes(d.generalNotes||[]); setPrivateNotes(d.privateNotes||[]); })
      .catch(() => {
        // Demo fallback
        setGeneralNotes([
          { _id:'1', text:'امتحان يوم الخميس القادم — حضور إلزامي', createdAt: new Date().toISOString() },
          { _id:'2', text:'إحضار كتاب المدرسة في الحصة القادمة',    createdAt: new Date().toISOString() },
        ]);
        setPrivateNotes([
          { _id:'3', text:'أحسنت في الامتحان الأخير، استمر على هذا المستوى', createdAt: new Date().toISOString() },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Helmet><title>الملاحظات | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Bell className="h-6 w-6 text-primary" /></div>
          <div>
            <h2 className="text-2xl font-extrabold mb-0.5">الملاحظات</h2>
            <p className="text-muted-foreground text-sm">ملاحظات المدرس الخاصة بك وبـ {YEAR_LABELS[user?.academicYear]||''}</p>
          </div>
        </div>

        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <Tabs defaultValue="general">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="general" className="flex-1 sm:flex-none gap-2">
                <Megaphone className="h-4 w-4" />عامة
                {generalNotes.length>0 && <span className="bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{generalNotes.length}</span>}
              </TabsTrigger>
              <TabsTrigger value="private" className="flex-1 sm:flex-none gap-2">
                <Lock className="h-4 w-4" />خاصة بي
                {privateNotes.length>0 && <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{privateNotes.length}</span>}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="mt-5 space-y-3">
              {generalNotes.length===0 ? (
                <div className="text-center py-16 bg-card border rounded-2xl border-dashed">
                  <StickyNote className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="font-semibold">لا توجد ملاحظات عامة</p>
                </div>
              ) : generalNotes.map((n,i)=>(
                <Card key={n._id} className={`border shadow-sm ${i===0?'border-primary/30 ring-1 ring-primary/10':''}`}>
                  <CardContent className="p-4 sm:p-5 flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${i===0?'bg-primary/15':'bg-muted'}`}>
                      <Megaphone className={`h-5 w-5 ${i===0?'text-primary':'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      {i===0 && <Badge className="text-xs bg-primary/10 text-primary border-primary/20 mb-1">أحدث</Badge>}
                      <p className="text-sm sm:text-base leading-relaxed font-medium">{n.text}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleDateString('ar-EG')}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="private" className="mt-5 space-y-3">
              {privateNotes.length===0 ? (
                <div className="text-center py-16 bg-card border rounded-2xl border-dashed">
                  <Lock className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="font-semibold">لا توجد ملاحظات خاصة</p>
                </div>
              ) : privateNotes.map((n,i)=>(
                <Card key={n._id} className={`border shadow-sm ${i===0?'border-orange-300/60 ring-1 ring-orange-200/40':''}`}>
                  <CardContent className="p-4 sm:p-5 flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${i===0?'bg-orange-100':'bg-muted'}`}>
                      <Lock className={`h-4 w-4 ${i===0?'text-orange-600':'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      {i===0 && <Badge variant="outline" className="text-xs text-orange-600 border-orange-300 mb-1">أحدث</Badge>}
                      <p className="text-sm sm:text-base leading-relaxed">{n.text}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleDateString('ar-EG')}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </>
  );
}
