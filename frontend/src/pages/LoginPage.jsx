import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { KeyRound, ArrowLeft, GraduationCap, BookOpen } from 'lucide-react';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Label }    from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { toast }   from 'sonner';

// Quick-fill demo codes
const DEMO_CODES = [
  { label: 'المعلم',        code: 'TEACHER2026', icon: BookOpen,      color: 'text-primary'   },
  { label: 'طالب — أول إعدادي', code: 'ST2026001',  icon: GraduationCap, color: 'text-blue-600' },
  { label: 'طالب — ثالث إعدادي',code: 'ST2026006',  icon: GraduationCap, color: 'text-purple-600' },
];

export default function LoginPage() {
  const [code,    setCode]    = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) { toast.error('يرجى إدخال الكود الخاص بك'); return; }

    setLoading(true);
    try {
      const user = await login(trimmed);
      toast.success(`أهلاً ${user.name} 👋`);
      const from = location.state?.from?.pathname;
      if (from && from !== '/') navigate(from, { replace: true });
      else navigate(user.role === 'teacher' ? '/teacher/home' : '/student/home', { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'الكود غير صحيح، حاول مرة أخرى');
    } finally {
      setLoading(false);
    }
  };

  const fillCode = (c) => {
    setCode(c);
    // auto-submit after short delay for UX
    setTimeout(() => {
      const form = document.getElementById('login-form');
      if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }, 100);
  };

  return (
    <>
      <Helmet><title>تسجيل الدخول | خطوة بلس</title></Helmet>

      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#0a0a0a] p-4 relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        <div className="w-full max-w-md space-y-4 relative z-10">
          {/* Main login card */}
          <Card className="shadow-xl border-0 ring-1 ring-border/50 bg-background/80 backdrop-blur-xl">
            <CardHeader className="text-center pt-8 pb-6">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center mb-6 shadow-lg shadow-primary/20">
                <KeyRound className="h-8 w-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-3xl font-extrabold tracking-tight">خطوة بلس</CardTitle>
              <CardDescription className="text-base mt-2">
                أدخل الكود السري الخاص بك
              </CardDescription>
            </CardHeader>

            <CardContent className="pb-8 px-8">
              <form id="login-form" onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="code" className="text-sm font-semibold">الكود السري</Label>
                  <Input
                    id="code"
                    type="text"
                    placeholder="مثال: TEACHER2026"
                    value={code}
                    onChange={e => setCode(e.target.value.toUpperCase())}
                    disabled={loading}
                    className="text-center text-xl font-bold tracking-widest h-14 bg-background border-2
                               focus-visible:ring-0 focus-visible:border-primary transition-colors uppercase"
                    dir="ltr"
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="characters"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full h-13 py-3.5 text-base font-bold shadow-md hover:shadow-lg
                             transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      جاري الدخول...
                    </span>
                  ) : (
                    <>دخول للمنصة <ArrowLeft className="h-5 w-5 rtl:rotate-180" /></>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Quick access for demo/testing */}
          <Card className="border border-dashed bg-card/60 backdrop-blur-sm shadow-sm">
            <CardContent className="p-4">
              <p className="text-center text-xs text-muted-foreground mb-3 font-medium">
                دخول سريع للتجربة
              </p>
              <div className="grid grid-cols-1 gap-2">
                {DEMO_CODES.map(({ label, code: c, icon: Icon, color }) => (
                  <button
                    key={c}
                    onClick={() => fillCode(c)}
                    disabled={loading}
                    className="flex items-center justify-between px-4 py-2.5 rounded-lg border
                               bg-background hover:bg-muted/60 hover:border-primary/30
                               transition-all text-right disabled:opacity-50 group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`h-4 w-4 ${color}`} />
                      <span className="text-sm font-medium">{label}</span>
                    </div>
                    <span className="font-mono text-sm text-muted-foreground group-hover:text-primary transition-colors">
                      {c}
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-muted-foreground mt-3 opacity-70">
                الطلاب: ST2026001 → ST2026010
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
