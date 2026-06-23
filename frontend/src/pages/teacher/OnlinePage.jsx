import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Play, FileText, Eye, EyeOff, Clock, Users, ChevronLeft, X, Plus, Edit2, Trash2, ArrowUp, ArrowDown, Globe, GlobeLock, BarChart2, Check, Loader2, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge }  from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Label }  from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { lessonsAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي',  icon: '١' },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي', icon: '٢' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي', icon: '٣' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي',   icon: '٤' },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي',  icon: '٥' },
];

// ── Viewers Modal ─────────────────────────────────────────────────────────────
function ViewersModal({ lessonId, title, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    lessonsAPI.getViewers(lessonId).then(d => setData(d)).catch(() => toast.error('فشل')).finally(() => setLoading(false));
  }, [lessonId]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h3 className="font-bold text-base">{title}</h3>
            {data && <p className="text-xs text-muted-foreground mt-0.5">{data.summary?.watched} من {data.summary?.total} طالب شاهد</p>}
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">
          {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div> : (
            <div className="space-y-4">
              {data?.watched?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center gap-1"><Check className="h-4 w-4" />شاهد ({data.watched.length})</h4>
                  <div className="space-y-1.5">
                    {data.watched.map(s => (
                      <div key={s._id} className="flex items-center gap-3 bg-green-50/60 rounded-lg px-3 py-2">
                        <Check className="h-3.5 w-3.5 text-green-600 shrink-0" />
                        <span className="text-sm font-medium">{s.name}</span>
                        <span className="text-xs text-muted-foreground mr-auto">{s.completed ? 'مكتمل' : 'جزئي'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data?.notWatched?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-1"><EyeOff className="h-4 w-4" />لم يشاهد ({data.notWatched.length})</h4>
                  <div className="space-y-1.5">
                    {data.notWatched.map(s => (
                      <div key={s._id} className="flex items-center gap-3 bg-red-50/50 rounded-lg px-3 py-2">
                        <EyeOff className="h-3.5 w-3.5 text-red-500 shrink-0" />
                        <span className="text-sm font-medium text-muted-foreground">{s.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Lesson Form Modal ─────────────────────────────────────────────────────────
function LessonModal({ lesson, yearKey, onClose, onSaved }) {
  const isEdit = !!lesson;
  const [form, setForm] = useState({
    title:       lesson?.title     || '',
    type:        lesson?.type      || 'video',
    published:   lesson?.published || false,
    videoUrl:    lesson?.videoUrl  || '',
    duration:    lesson?.duration  || '',
    fileUrl:     lesson?.fileUrl   || '',
    fileType:    lesson?.fileType  || 'pdf',
    fileSize:    lesson?.fileSize  || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('العنوان مطلوب'); return; }
    setSaving(true);
    try {
      const payload = { ...form, academicYear: yearKey };
      if (isEdit) { await lessonsAPI.update(lesson._id, payload); toast.success('تم التعديل'); }
      else         { await lessonsAPI.create(payload);             toast.success('تم الإضافة'); }
      onSaved();
    } catch (err) { toast.error(err?.response?.data?.message || 'فشلت العملية'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b">
          <h3 className="font-bold">{isEdit ? 'تعديل الدرس' : 'إضافة درس جديد'}</h3>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label>عنوان الدرس <span className="text-destructive">*</span></Label>
            <Input value={form.title} onChange={e => set('title', e.target.value)} placeholder="مثال: الوحدة الأولى — مقدمة" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>النوع</Label>
              <Select value={form.type} onValueChange={v => set('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="video">فيديو</SelectItem><SelectItem value="file">ملف</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الحالة</Label>
              <button type="button" onClick={() => set('published', !form.published)}
                className={`flex items-center gap-2 px-3 h-10 rounded-md border text-sm w-full ${form.published ? 'border-green-400 bg-green-50 text-green-700' : 'border-border bg-background text-muted-foreground'}`}>
                {form.published ? <><Globe className="h-4 w-4" /> منشور</> : <><GlobeLock className="h-4 w-4" /> مسودة</>}
              </button>
            </div>
          </div>
          {form.type === 'video' ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>رابط الفيديو (YouTube / Cloudinary)</Label>
                <Input value={form.videoUrl} onChange={e => set('videoUrl', e.target.value)} placeholder="https://..." dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>المدة</Label>
                <Input value={form.duration} onChange={e => set('duration', e.target.value)} placeholder="35:00" dir="ltr" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>رابط الملف</Label>
                <Input value={form.fileUrl} onChange={e => set('fileUrl', e.target.value)} placeholder="https://..." dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>النوع</Label>
                <Input value={form.fileType} onChange={e => set('fileType', e.target.value)} placeholder="pdf" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>الحجم</Label>
                <Input value={form.fileSize} onChange={e => set('fileSize', e.target.value)} placeholder="2.5 MB" dir="ltr" />
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-3 p-5 border-t">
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

// ── Year Content ──────────────────────────────────────────────────────────────
function YearContent({ yearKey }) {
  const [lessons,  setLessons]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [viewers,  setViewers]  = useState(null);
  const [modal,    setModal]    = useState(null);

  const load = () => {
    setLoading(true);
    lessonsAPI.getAll({ year: yearKey })
      .then(d => setLessons((d.lessons || []).sort((a,b) => a.order - b.order)))
      .catch(() => toast.error('فشل تحميل الدروس'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [yearKey]);

  const handleDelete = async (id) => {
    if (!window.confirm('حذف الدرس؟')) return;
    try { await lessonsAPI.remove(id); toast.success('تم الحذف'); load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل الحذف'); }
  };

  const handleToggle = async (lesson) => {
    try { await lessonsAPI.togglePublish(lesson._id); load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل'); }
  };

  const moveLesson = async (lesson, dir) => {
    const idx = lessons.findIndex(l => l._id === lesson._id);
    const next = idx + dir;
    if (next < 0 || next >= lessons.length) return;
    const updated = [...lessons];
    [updated[idx], updated[next]] = [updated[next], updated[idx]];
    const reorderData = updated.map((l, i) => ({ lessonId: l._id, order: i + 1 }));
    try { await lessonsAPI.reorder(reorderData); load(); }
    catch { toast.error('فشل إعادة الترتيب'); }
  };

  const videos = lessons.filter(l => l.type === 'video');
  const files  = lessons.filter(l => l.type === 'file');

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-8">
      {/* Videos */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><Play className="h-5 w-5 text-primary" />الفيديوهات ({videos.length})</h3>
          <Button size="sm" className="gap-2" onClick={() => setModal({ type: 'video' })}><Plus className="h-4 w-4" />إضافة فيديو</Button>
        </div>
        {videos.length === 0 ? (
          <div className="text-center py-10 bg-card border rounded-2xl border-dashed"><p className="text-muted-foreground">لا توجد فيديوهات</p></div>
        ) : (
          <div className="space-y-3">
            {videos.map((lesson, idx) => (
              <Card key={lesson._id} className={`border shadow-sm ${!lesson.published ? 'opacity-75 border-dashed' : ''}`}>
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="flex flex-col gap-1 shrink-0 mt-1">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveLesson(lesson, -1)} disabled={idx===0}><ArrowUp className="h-3 w-3" /></Button>
                    <span className="text-xs text-center font-mono text-muted-foreground">{lesson.order}</span>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveLesson(lesson, 1)} disabled={idx===videos.length-1}><ArrowDown className="h-3 w-3" /></Button>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${lesson.published ? 'bg-primary/10' : 'bg-muted'}`}>
                    <Play className={`h-5 w-5 ${lesson.published ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-sm">{lesson.title}</p>
                      <Badge className={`text-xs ${lesson.published ? 'bg-green-600 text-white' : 'text-orange-600 border-orange-300'}`} variant={lesson.published ? 'default' : 'outline'}>
                        {lesson.published ? '● منشور' : '○ مسودة'}
                      </Badge>
                    </div>
                    {lesson.duration && <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1"><Clock className="h-3 w-3" />{lesson.duration}</p>}
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setViewers({ id: lesson._id, title: lesson.title })}>
                        <Users className="h-3.5 w-3.5" />من شاهد
                      </Button>
                      <Button variant="outline" size="sm" className={`gap-1.5 h-8 text-xs ${lesson.published ? 'text-orange-600 border-orange-300' : 'text-green-700 border-green-300'}`} onClick={() => handleToggle(lesson)}>
                        {lesson.published ? <><GlobeLock className="h-3.5 w-3.5" />إخفاء</> : <><Globe className="h-3.5 w-3.5" />نشر</>}
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1.5 h-8 text-xs hover:text-primary" onClick={() => setModal({ lesson })}><Edit2 className="h-3.5 w-3.5" />تعديل</Button>
                      <Button variant="ghost" size="sm" className="gap-1.5 h-8 text-xs hover:text-destructive" onClick={() => handleDelete(lesson._id)}><Trash2 className="h-3.5 w-3.5" />حذف</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Files */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />الملفات ({files.length})</h3>
          <Button size="sm" className="gap-2" onClick={() => setModal({ type: 'file' })}><Plus className="h-4 w-4" />إضافة ملف</Button>
        </div>
        {files.length === 0 ? (
          <div className="text-center py-8 bg-card border rounded-2xl border-dashed"><p className="text-muted-foreground">لا توجد ملفات</p></div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {files.map(lesson => (
              <Card key={lesson._id} className="border shadow-sm">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{lesson.title}</p>
                    <div className="flex gap-2 mt-0.5">
                      {lesson.fileType && <Badge variant="outline" className="text-xs py-0 px-2 h-5 uppercase">{lesson.fileType}</Badge>}
                      {lesson.fileSize && <span className="text-xs text-muted-foreground">{lesson.fileSize}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hover:text-primary" onClick={() => setModal({ lesson })}><Edit2 className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hover:text-destructive" onClick={() => handleDelete(lesson._id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {viewers && <ViewersModal lessonId={viewers.id} title={viewers.title} onClose={() => setViewers(null)} />}
      {modal?.lesson && <LessonModal lesson={modal.lesson} yearKey={yearKey} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal?.type   && <LessonModal yearKey={yearKey} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
    </div>
  );
}

export default function OnlinePage() {
  const [selectedYear, setSelectedYear] = useState(null);
  return (
    <>
      <Helmet><title>أون لاين | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        {!selectedYear ? (
          <>
            <div>
              <h2 className="text-2xl font-extrabold mb-1">أون لاين</h2>
              <p className="text-muted-foreground text-sm">إدارة المحتوى الرقمي لكل مرحلة</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ACADEMIC_YEARS.map(year => (
                <Card key={year.value} className="border shadow-sm hover:shadow-md transition-all cursor-pointer hover:border-primary/40 group" onClick={() => setSelectedYear(year.value)}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl font-black text-primary">{year.icon}</div>
                      <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <h3 className="font-bold text-base">{year.label}</h3>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" className="gap-2 h-9" onClick={() => setSelectedYear(null)}>
                <ChevronLeft className="h-4 w-4 rotate-180" />رجوع
              </Button>
              <div>
                <h2 className="text-xl font-extrabold">{ACADEMIC_YEARS.find(y => y.value === selectedYear)?.label}</h2>
                <p className="text-xs text-muted-foreground">إدارة الفيديوهات والملفات</p>
              </div>
            </div>
            <YearContent key={selectedYear} yearKey={selectedYear} />
          </>
        )}
      </div>
    </>
  );
}
