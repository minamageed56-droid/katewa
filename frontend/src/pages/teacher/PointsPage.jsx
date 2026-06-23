import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Star, Plus, Minus, Trash2, Loader2, AlertCircle, X, Save } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Label }  from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { pointsAPI, studentsAPI } from '@/api/services';
import { toast } from 'sonner';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

function AddPointModal({ students, onClose, onSaved }) {
  const [studentId, setStudentId] = useState('');
  const [type,      setType]      = useState('add');
  const [amount,    setAmount]    = useState('');
  const [reason,    setReason]    = useState('');
  const [saving,    setSaving]    = useState(false);

  const handleSave = async () => {
    if (!studentId || !amount || !reason.trim()) { toast.error('جميع الحقول مطلوبة'); return; }
    setSaving(true);
    try {
      await pointsAPI.add({ studentId, type, amount: Number(amount), reason: reason.trim() });
      toast.success(`تم ${type === 'add' ? 'إضافة' : 'خصم'} ${amount} نقطة`);
      onSaved();
    } catch (err) { toast.error(err?.response?.data?.message || 'فشلت العملية'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b">
          <h3 className="font-bold">إضافة / خصم نقاط</h3>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label>الطالب <span className="text-destructive">*</span></Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger><SelectValue placeholder="اختر طالباً..." /></SelectTrigger>
              <SelectContent>{students.map(s => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>النوع</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">إضافة ✓</SelectItem>
                  <SelectItem value="remove">خصم ✗</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>عدد النقاط <span className="text-destructive">*</span></Label>
              <Input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="مثال: 10" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>السبب <span className="text-destructive">*</span></Label>
            <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="مثال: تميّز في الواجب" />
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>إلغاء</Button>
          <Button className={`flex-1 gap-2 ${type === 'remove' ? 'bg-red-600 hover:bg-red-700' : ''}`} onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : type === 'add' ? <Plus className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
            {saving ? 'جاري الحفظ...' : type === 'add' ? 'إضافة نقاط' : 'خصم نقاط'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PointsPage() {
  const [yearFilter,   setYearFilter]   = useState('');
  const [leaderboard,  setLeaderboard]  = useState([]);
  const [allStudents,  setAllStudents]  = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [modal,        setModal]        = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [pData, sData] = await Promise.all([
        pointsAPI.getLeaderboard(yearFilter ? { year: yearFilter } : {}),
        studentsAPI.getAll({ limit: 200 }),
      ]);
      setLeaderboard(pData.leaderboard || []);
      setAllStudents(sData.data || []);
    } catch { toast.error('فشل تحميل البيانات'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [yearFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('حذف هذه المعاملة؟')) return;
    try { await pointsAPI.remove(id); toast.success('تم الحذف'); load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'فشل الحذف'); }
  };

  return (
    <>
      <Helmet><title>النقاط | نظام المعلم</title></Helmet>
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-extrabold">النقاط والمكافآت</h2>
          <div className="flex gap-3 w-full sm:w-auto">
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="h-10 w-full sm:w-48"><SelectValue placeholder="كل السنوات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">كل السنوات</SelectItem>
                {ACADEMIC_YEARS.map(y => <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button className="gap-2 shrink-0" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> إضافة نقاط</Button>
          </div>
        </div>

        {loading && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}

        {!loading && leaderboard.length === 0 && (
          <div className="text-center py-20 bg-card border rounded-2xl border-dashed">
            <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-bold">لا توجد نقاط بعد</h3>
          </div>
        )}

        {!loading && leaderboard.length > 0 && (
          <div className="space-y-3">
            {leaderboard.map((entry, idx) => (
              <Card key={entry._id} className={`border shadow-sm ${idx < 3 ? 'border-primary/20' : ''}`}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg shrink-0 ${
                    idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                    idx === 1 ? 'bg-slate-100 text-slate-600' :
                    idx === 2 ? 'bg-orange-100 text-orange-600' : 'bg-muted text-muted-foreground'
                  }`}>{idx + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold">{entry._id?.name || '—'}</p>
                    <p className="text-xs text-muted-foreground">{entry._id?.codePlain} • {entry.total} معاملة</p>
                  </div>
                  <div className="text-left">
                    <p className={`text-2xl font-black ${entry.balance >= 0 ? 'text-primary' : 'text-red-600'}`}>{entry.balance}</p>
                    <p className="text-xs text-muted-foreground">نقطة</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      {modal && <AddPointModal students={allStudents} onClose={() => setModal(false)} onSaved={() => { setModal(false); load(); }} />}
    </>
  );
}
