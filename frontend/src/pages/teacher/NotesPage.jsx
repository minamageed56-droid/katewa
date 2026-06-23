import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { MessageSquare, Plus, Trash2, User, Users, Send, StickyNote, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button }   from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge }    from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notesAPI, studentsAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

export default function NotesPage() {
  const [tab,          setTab]          = useState('general');
  const [generalNotes, setGeneralNotes] = useState([]);
  const [privateNotes, setPrivateNotes] = useState([]);
  const [students,     setStudents]     = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [genYear,      setGenYear]      = useState('');
  const [genText,      setGenText]      = useState('');
  const [privStudent,  setPrivStudent]  = useState('');
  const [privText,     setPrivText]     = useState('');
  const [sending,      setSending]      = useState(false);

  useEffect(() => {
    studentsAPI.getAll({ limit: 200 }).then(d => setStudents(d.data || [])).catch(() => {});
    loadNotes();
  }, []);

  const loadNotes = async () => {
    setLoading(true);
    try {
      const [gd, pd] = await Promise.all([
        notesAPI.getAll({ type: 'general' }),
        notesAPI.getAll({ type: 'private' }),
      ]);
      setGeneralNotes(gd.notes || []);
      setPrivateNotes(pd.notes || []);
    } catch { toast.error('فشل تحميل الملاحظات'); }
    finally { setLoading(false); }
  };

  const addGeneral = async () => {
    if (!genYear || !genText.trim()) { toast.error('اختر السنة واكتب الملاحظة'); return; }
    setSending(true);
    try {
      await notesAPI.create({ type: 'general', text: genText.trim(), academicYear: genYear });
      toast.success('تم إرسال الملاحظة');
      setGenText('');
      loadNotes();
    } catch (err) { toast.error(err?.response?.data?.message || 'فشل الإرسال'); }
    finally { setSending(false); }
  };

  const addPrivate = async () => {
    if (!privStudent || !privText.trim()) { toast.error('اختر الطالب واكتب الملاحظة'); return; }
    setSending(true);
    try {
      await notesAPI.create({ type: 'private', text: privText.trim(), studentId: privStudent });
      toast.success('تم إرسال الملاحظة');
      setPrivText('');
      loadNotes();
    } catch (err) { toast.error(err?.response?.data?.message || 'فشل الإرسال'); }
    finally { setSending(false); }
  };

  const deleteNote = async (id) => {
    if (!window.confirm('حذف الملاحظة؟')) return;
    try { await notesAPI.remove(id); toast.success('تم الحذف'); loadNotes(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل الحذف'); }
  };

  const YEAR_LABEL = Object.fromEntries(ACADEMIC_YEARS.map(y => [y.value, y.label]));

  return (
    <>
      <Helmet><title>الملاحظات | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold mb-1">الملاحظات</h2>
          <p className="text-muted-foreground text-sm">ملاحظات عامة للمراحل وملاحظات خاصة للطلاب</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="general" className="flex-1 sm:flex-none gap-2"><Users className="h-4 w-4" />عامة <Badge variant="secondary">{generalNotes.length}</Badge></TabsTrigger>
            <TabsTrigger value="private" className="flex-1 sm:flex-none gap-2"><User className="h-4 w-4" />خاصة <Badge variant="secondary">{privateNotes.length}</Badge></TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-5 mt-5">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="text-base">إضافة ملاحظة عامة</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Select value={genYear} onValueChange={setGenYear}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="اختر المرحلة الدراسية..." /></SelectTrigger>
                  <SelectContent>{ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}</SelectContent>
                </Select>
                <Textarea placeholder="اكتب الملاحظة..." value={genText} onChange={e => setGenText(e.target.value)} rows={3} className="resize-none" />
                <Button onClick={addGeneral} disabled={!genYear || !genText.trim() || sending} className="w-full gap-2">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} إرسال
                </Button>
              </CardContent>
            </Card>

            {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> :
              generalNotes.length === 0 ? (
                <div className="text-center py-12 bg-card border rounded-2xl border-dashed">
                  <StickyNote className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="text-muted-foreground">لا توجد ملاحظات عامة</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {generalNotes.map(n => (
                    <Card key={n._id} className="border shadow-sm">
                      <CardContent className="p-4 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                            <Badge variant="secondary" className="text-xs">{YEAR_LABEL[n.academicYear] || n.academicYear}</Badge>
                            <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString('ar-EG')}</span>
                          </div>
                          <p className="text-sm leading-relaxed">{n.text}</p>
                        </div>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:text-destructive shrink-0" onClick={() => deleteNote(n._id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )
            }
          </TabsContent>

          <TabsContent value="private" className="space-y-5 mt-5">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="text-base">إضافة ملاحظة خاصة</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Select value={privStudent} onValueChange={setPrivStudent}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="اختر الطالب..." /></SelectTrigger>
                  <SelectContent>{students.map(s => <SelectItem key={s._id} value={s._id}>{s.name} — {s.academicYearLabel}</SelectItem>)}</SelectContent>
                </Select>
                <Textarea placeholder="اكتب الملاحظة الخاصة..." value={privText} onChange={e => setPrivText(e.target.value)} rows={3} className="resize-none" />
                <Button onClick={addPrivate} disabled={!privStudent || !privText.trim() || sending} className="w-full gap-2">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} إرسال
                </Button>
              </CardContent>
            </Card>

            {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> :
              privateNotes.length === 0 ? (
                <div className="text-center py-12 bg-card border rounded-2xl border-dashed">
                  <StickyNote className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="text-muted-foreground">لا توجد ملاحظات خاصة</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {privateNotes.map(n => (
                    <Card key={n._id} className="border shadow-sm">
                      <CardContent className="p-4 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                          <User className="h-5 w-5 text-orange-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                            <span className="font-bold text-sm">{n.student?.name || '—'}</span>
                            <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString('ar-EG')}</span>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">{n.text}</p>
                        </div>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:text-destructive shrink-0" onClick={() => deleteNote(n._id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )
            }
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
