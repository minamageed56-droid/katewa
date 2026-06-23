import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useTheme } from '@/contexts/ThemeContext.jsx';

const PAGE_TITLES = {
  '/teacher/home': 'الرئيسية (المعلم)',
  '/groups': 'المجموعات',
  '/students': 'الطلاب',
  '/attendance': 'الحضور',
  '/payments': 'الفلوس',
  '/teacher/exams': 'الامتحانات',
  '/teacher/grades': 'الدرجات',
  '/teacher/rankings': 'ترتيب الطلاب',
  '/teacher/points': 'النقاط',
  '/teacher/reports': 'التقارير',
  '/teacher/heroes': 'أبطال مروا من هنا',
  '/teacher/account': 'الحساب',
  
  '/student/home': 'الرئيسية (الطالب)',
  '/student/schedule': 'جدولي',
  '/student/payments': 'الفلوس',
  '/student/exams': 'الامتحانات',
  '/student/grades': 'الدرجات',
  '/student/rankings': 'الترتيب',
  '/student/points': 'النقاط',
  '/student/heroes': 'أبطال مروا من هنا',
  '/student/account': 'الحساب'
};

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const pageTitle = PAGE_TITLES[location.pathname] || 'لوحة التحكم';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="flex h-16 items-center gap-4 px-4 lg:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
        </Button>

        <h1 className="text-xl font-bold">{pageTitle}</h1>

        <div className="mr-auto flex items-center gap-2 sm:gap-4">
          <div className="hidden md:flex flex-col text-left">
            <span className="text-sm font-semibold">{user?.name}</span>
            <span className="text-xs text-muted-foreground">{user?.role === 'teacher' ? 'مدرس' : 'طالب'}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggleTheme} title="تغيير المظهر">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive"></span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="تسجيل الخروج"
            >
              <LogOut className="h-5 w-5 text-destructive" />
            </Button>
          </div>

          <Avatar className="h-9 w-9 border border-border">
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {user?.avatar || 'X'}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}