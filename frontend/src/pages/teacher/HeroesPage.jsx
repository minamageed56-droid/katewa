import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Medal, Plus, Edit, Trash2, Loader2, X, Save } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Label }  from '@/components/ui/label';
import { heroesAPI } from '@/api/services';
import { toast } from 'sonner';

function HeroModal({ hero, onClose, onSaved }) {
  const isEdit = !!hero;
  const [form, setForm] = useState({ name: hero?.name||'', achievement: hero?.achievement||'', graduationYear: hero?.graduationYear||'', order: hero?.order||0 });
  const [saving, setSaving] = useState(false);
  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  const handleSave = async () => {
    if (!form.name.trim() || !form.achievement.trim()) { toast.error('الاسم والإنجاز مطلوبان'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => v && fd.append(k, v));
      if (isEdit) { await heroesAPI.update(hero._id, fd); toast.success('تم التعديل'); }
      else         { await heroesAPI.create(fd);           toast.success('تم الإضافة'); }
      onSaved();
    } catch (err) { toast.error(err?.response?.data?.message || 'فشلت العملية'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-md" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b">
          <h3 className="font-bold">{isEdit ? 'تعديل البطل' : 'إضافة بطل جديد'}</h3>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1.5"><Label>الاسم <span className="text-destructive">*</span></Label><Input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="اسم البطل" autoFocus /></div>
          <div className="space-y-1.5"><Label>الإنجاز <span className="text-destructive">*</span></Label><Input value={form.achievement} onChange={e=>set('achievement',e.target.value)} placeholder="مثال: حصل على المركز الأول في المحافظة" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>سنة التخرج</Label><Input value={form.graduationYear} onChange={e=>set('graduationYear',e.target.value)} placeholder="2024" dir="ltr" /></div>
            <div className="space-y-1.5"><Label>الترتيب</Label><Input type="number" min="0" value={form.order} onChange={e=>set('order',e.target.value)} /></div>
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>إلغاء</Button>
          <Button className="flex-1 gap-2" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? 'جاري الحفظ...' : 'حفظ'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function HeroesPage() {
  const [heroes,  setHeroes]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);

  const load = () => {
    setLoading(true);
    heroesAPI.getAll().then(d=>setHeroes(d.heroes||[])).catch(()=>toast.error('فشل تحميل الأبطال')).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);

  const handleDelete = async (id) => {
    if (!window.confirm('حذف هذا البطل؟')) return;
    try { await heroesAPI.remove(id); toast.success('تم الحذف'); load(); }
    catch (err) { toast.error(err?.response?.data?.message||'فشل الحذف'); }
  };

  return (
    <>
      <Helmet><title>أبطال مروا من هنا | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div><h2 className="text-2xl font-extrabold mb-1">أبطال مروا من هنا</h2><p className="text-muted-foreground text-sm">{loading?'...': `${heroes.length} بطل`}</p></div>
          <Button className="gap-2" onClick={()=>setModal('new')}><Plus className="h-4 w-4" />إضافة بطل</Button>
        </div>
        {loading && <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
        {!loading && heroes.length===0 && (
          <div className="text-center py-20 bg-card border rounded-2xl border-dashed">
            <Medal className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-bold">لا يوجد أبطال بعد</h3>
          </div>
        )}
        {!loading && heroes.length>0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {heroes.map(hero=>(
              <Card key={hero._id} className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-4">
                    <Medal className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-lg text-center">{hero.name}</h3>
                  {hero.graduationYear && <p className="text-xs text-center text-muted-foreground mt-0.5">تخرج {hero.graduationYear}</p>}
                  <p className="text-sm text-muted-foreground text-center mt-3 leading-relaxed">{hero.achievement}</p>
                  <div className="flex gap-2 mt-4 pt-4 border-t">
                    <Button variant="outline" size="sm" className="flex-1 gap-2" onClick={()=>setModal({hero})}><Edit className="h-4 w-4" />تعديل</Button>
                    <Button variant="outline" size="sm" className="flex-1 gap-2 hover:text-destructive hover:border-destructive/30" onClick={()=>handleDelete(hero._id)}><Trash2 className="h-4 w-4" />حذف</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      {modal==='new'  && <HeroModal onClose={()=>setModal(null)} onSaved={()=>{setModal(null);load();}} />}
      {modal?.hero    && <HeroModal hero={modal.hero} onClose={()=>setModal(null)} onSaved={()=>{setModal(null);load();}} />}
    </>
  );
}
