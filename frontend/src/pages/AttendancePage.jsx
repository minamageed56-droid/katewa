import React, { useState, useMemo, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import {
  Check, X, Save, ClipboardCheck, Loader2, AlertCircle,
  Calendar, Users, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { groupsAPI, attendanceAPI } from '@/api/services';

const ACADEMIC_YEARS = [
  { value: 'first-prep',  label: 'الصف الأول الإعدادي'  },
  { value: 'second-prep', label: 'الصف الثاني الإعدادي' },
  { value: 'third-prep',  label: 'الصف الثالث الإعدادي' },
  { value: 'first-sec',   label: 'الصف الأول الثانوي'   },
  { value: 'second-sec',  label: 'الصف الثاني الثانوي'  },
];

const toDateStr = (d) => d.toISOString().slice(0, 10);
const today = toDateStr(new Date());

function formatDateAr(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function AttendancePage() {
  const [selectedYear,  setSelectedYear]  = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedDate,  setSelectedDate]  = useState(today);
  const [attendance,    setAttendance]    = useState({});
  const [saving,        setSaving]        = useState(false);

  const [groups,        setGroups]        = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const [sheet,         setSheet]         = useState([]);
  const [loadingSheet,  setLoadingSheet]  = useState(false);
  const [sheetError,    setSheetError]    = useState(null);

  // ── Load groups when year changes ─────────────────────────────────────────
  useEffect(() => {
    if (!selectedYear) { setGroups([]); return; }
    setLoadingGroups(true);
    groupsAPI.getAll({ year: selectedYear, active: true })
      .then((d) => setGroups(d.groups || []))
      .catch(() => toast.error('فشل تحميل المجموعات'))
      .finally(() => setLoadingGroups(false));
  }, [selectedYear]);

  // ── Load attendance sheet when group or date changes ─────────────────────
  useEffect(() => {
    if (!selectedGroup) { setSheet([]); setAttendance({}); return; }
    setLoadingSheet(true);
    setSheetError(null);
    attendanceAPI.getSheet(selectedGroup, selectedDate)
      .then((d) => {
        setSheet(d.sheet || []);
        const pre = {};
        (d.sheet || []).forEach((r) => {
          if (r.status) pre[r.student._id] = r.status;
        });
        setAttendance(pre);
      })
      .catch(() => setSheetError('فشل تحميل كشف الحضور'))
      .finally(() => setLoadingSheet(false));
  }, [selectedGroup, selectedDate]);

  const handleYearChange = (val) => {
    setSelectedYear(val);
    setSelectedGroup('');
    setSheet([]);
    setAttendance({});
  };

  const mark = (studentId, status) => {
    setAttendance((prev) => {
      // toggle: click same button again → unmark
      if (prev[studentId] === status) {
        const next = { ...prev };
        delete next[studentId];
        return next;
      }
      return { ...prev, [studentId]: status };
    });
  };

  const markAll = (status) => {
    const all = {};
    sheet.forEach(r => { all[r.student._id] = status; });
    setAttendance(all);
  };

  const handleSave = async () => {
    if (!selectedGroup) return;
    const records = sheet.map((r) => ({
      studentId: r.student._id,
      status:    attendance[r.student._id] || 'absent',
    }));
    setSaving(true);
    try {
      await attendanceAPI.bulkSubmit({ groupId: selectedGroup, date: selectedDate, records });
      toast.success('تم حفظ كشف الحضور بنجاح ✓');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'فشل حفظ الكشف');
    } finally {
      setSaving(false);
    }
  };

  const changeDate = (days) => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    if (toDateStr(d) <= today) setSelectedDate(toDateStr(d));
  };

  const markedCount  = Object.keys(attendance).length;
  const presentCount = Object.values(attendance).filter((v) => v === 'present').length;
  const absentCount  = Object.values(attendance).filter((v) => v === 'absent').length;
  const unmarkedCount = sheet.length - markedCount;
  const allMarked = sheet.length > 0 && markedCount === sheet.length;

  const selectedGroupData = groups.find(g => g._id === selectedGroup);

  return (
    <>
      <Helmet><title>تسجيل الحضور | نظام المعلم</title></Helmet>

      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-card p-5 rounded-2xl border shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold mb-0.5">كشف الحضور والغياب</h2>
              <p className="text-muted-foreground text-sm">سجّل حضور الطلاب لكل مجموعة بسهولة</p>
            </div>
            {sheet.length > 0 && (
              <div className="flex gap-2 text-sm">
                <span className="flex items-center gap-1.5 bg-green-100 text-green-700 rounded-full px-3 py-1 font-bold">
                  <Check className="h-3.5 w-3.5" /> {presentCount} حضر
                </span>
                <span className="flex items-center gap-1.5 bg-red-100 text-red-700 rounded-full px-3 py-1 font-bold">
                  <X className="h-3.5 w-3.5" /> {absentCount} غاب
                </span>
                {unmarkedCount > 0 && (
                  <span className="flex items-center gap-1.5 bg-muted text-muted-foreground rounded-full px-3 py-1 font-bold">
                    {unmarkedCount} لم يُسجَّل
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Filters */}
        <Card className="border shadow-sm">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold">السنة الدراسية</label>
                <Select value={selectedYear} onValueChange={handleYearChange}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="اختر السنة الدراسية..." />
                  </SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_YEARS.map((y) => (
                      <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">المجموعة</label>
                <Select value={selectedGroup} onValueChange={setSelectedGroup} disabled={!selectedYear || loadingGroups}>
                  <SelectTrigger className="h-11 disabled:opacity-50">
                    <SelectValue placeholder={loadingGroups ? 'جاري التحميل...' : 'اختر المجموعة...'} />
                  </SelectTrigger>
                  <SelectContent>
                    {groups.map((g) => (
                      <SelectItem key={g._id} value={g._id}>
                        <div className="flex items-center gap-2">
                          <span>{g.name}</span>
                          {g.studentCount > 0 && (
                            <span className="text-xs text-muted-foreground">({g.studentCount} طالب)</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date selector */}
            {selectedGroup && (
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" /> التاريخ
                </label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline" size="icon" className="h-11 w-11 shrink-0"
                    onClick={() => changeDate(-1)}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                  <div className="flex-1">
                    <input
                      type="date"
                      value={selectedDate}
                      max={today}
                      onChange={e => setSelectedDate(e.target.value)}
                      className="w-full h-11 border rounded-lg px-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <Button
                    variant="outline" size="icon" className="h-11 w-11 shrink-0"
                    onClick={() => changeDate(1)}
                    disabled={selectedDate >= today}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  {selectedDate !== today && (
                    <Button variant="outline" size="sm" className="h-11 gap-1.5 shrink-0" onClick={() => setSelectedDate(today)}>
                      <RefreshCw className="h-3.5 w-3.5" /> اليوم
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{formatDateAr(selectedDate)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Empty states */}
        {!selectedYear && (
          <div className="text-center p-14 bg-card border rounded-2xl border-dashed">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-30" />
            <h3 className="text-lg font-bold text-muted-foreground">ابدأ باختيار السنة الدراسية</h3>
          </div>
        )}

        {selectedYear && !selectedGroup && !loadingGroups && (
          <div className="text-center p-14 bg-card border rounded-2xl border-dashed">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-30" />
            <h3 className="text-lg font-bold text-muted-foreground">اختر المجموعة لعرض الكشف</h3>
          </div>
        )}

        {/* Loading sheet */}
        {loadingSheet && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Error */}
        {sheetError && (
          <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p>{sheetError}</p>
          </div>
        )}

        {/* Sheet */}
        {!loadingSheet && !sheetError && sheet.length > 0 && (
          <div className="space-y-4">
            {/* Controls bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card border rounded-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{selectedGroupData?.name}</span>
                <Badge variant="secondary">{sheet.length} طالب</Badge>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm" variant="outline"
                  className="gap-1.5 h-8 text-xs border-green-500/50 text-green-700 hover:bg-green-50"
                  onClick={() => markAll('present')}
                >
                  <Check className="h-3.5 w-3.5" /> الكل حضر
                </Button>
                <Button
                  size="sm" variant="outline"
                  className="gap-1.5 h-8 text-xs border-red-500/50 text-red-700 hover:bg-red-50"
                  onClick={() => markAll('absent')}
                >
                  <X className="h-3.5 w-3.5" /> الكل غاب
                </Button>
                <Button
                  size="sm"
                  className="gap-1.5 h-8 text-xs"
                  disabled={saving || sheet.length === 0}
                  onClick={handleSave}
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  {saving ? 'جاري الحفظ...' : `حفظ الكشف (${markedCount}/${sheet.length})`}
                </Button>
              </div>
            </div>

            {/* Student cards */}
            <div className="grid gap-2.5">
              {sheet.map(({ student }, idx) => {
                const status = attendance[student._id];
                const isPresent = status === 'present';
                const isAbsent  = status === 'absent';
                return (
                  <div
                    key={student._id}
                    className={`flex items-center rounded-xl border transition-all duration-150 overflow-hidden ${
                      isPresent ? 'border-green-400 bg-green-50/60 shadow-sm' :
                      isAbsent  ? 'border-red-400  bg-red-50/60  shadow-sm' :
                                  'border-border   bg-card'
                    }`}
                  >
                    {/* Index */}
                    <div className={`w-10 shrink-0 flex items-center justify-center self-stretch text-sm font-bold ${
                      isPresent ? 'bg-green-500 text-white' :
                      isAbsent  ? 'bg-red-500   text-white' :
                                  'bg-muted/50  text-muted-foreground'
                    }`}>
                      {idx + 1}
                    </div>

                    {/* Name */}
                    <div className="flex-1 px-4 py-3 min-w-0">
                      <p className="font-bold text-base leading-tight">{student.name}</p>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">{student.code}</p>
                    </div>

                    {/* Status badge */}
                    <div className="px-3 shrink-0">
                      {isPresent && <span className="text-xs font-bold text-green-700 bg-green-100 rounded-full px-2 py-0.5">حضر ✓</span>}
                      {isAbsent  && <span className="text-xs font-bold text-red-700   bg-red-100   rounded-full px-2 py-0.5">غاب ✗</span>}
                      {!status   && <span className="text-xs text-muted-foreground">لم يُسجَّل</span>}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 px-3 py-3 shrink-0">
                      <button
                        onClick={() => mark(student._id, 'present')}
                        className={`flex items-center justify-center gap-1.5 w-20 h-10 rounded-lg font-bold text-sm transition-all duration-150 ${
                          isPresent
                            ? 'bg-green-500 text-white shadow-md scale-105'
                            : 'border-2 border-green-400/60 text-green-700 hover:bg-green-100'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        <span>حضر</span>
                      </button>
                      <button
                        onClick={() => mark(student._id, 'absent')}
                        className={`flex items-center justify-center gap-1.5 w-20 h-10 rounded-lg font-bold text-sm transition-all duration-150 ${
                          isAbsent
                            ? 'bg-red-500 text-white shadow-md scale-105'
                            : 'border-2 border-red-400/60 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        <X className="h-4 w-4" />
                        <span>غاب</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom save button (sticky feel) */}
            {sheet.length > 5 && (
              <div className="sticky bottom-4 flex justify-end pt-2">
                <Button
                  size="lg"
                  className="gap-2 shadow-lg px-8"
                  disabled={saving || sheet.length === 0}
                  onClick={handleSave}
                >
                  {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                  {saving ? 'جاري الحفظ...' : `حفظ الكشف — ${markedCount} من ${sheet.length}`}
                  {!allMarked && markedCount > 0 && (
                    <span className="text-xs opacity-75">({unmarkedCount} لم يُسجَّل → سيُعدّ غائباً)</span>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Empty group */}
        {!loadingSheet && !sheetError && selectedGroup && sheet.length === 0 && !loadingGroups && (
          <div className="text-center p-14 bg-card border rounded-2xl border-dashed">
            <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-30" />
            <p className="font-bold text-muted-foreground">لا يوجد طلاب في هذه المجموعة</p>
          </div>
        )}
      </div>
    </>
  );
}