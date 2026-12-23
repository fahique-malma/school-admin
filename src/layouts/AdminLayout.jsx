import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Image,
  Users,
  ClipboardCheck,
  IndianRupee,
  FileText,
  GraduationCap,
  Mail,
  ClipboardList,
  Trophy,
  Newspaper,
  CalendarDays,
  Megaphone,
  Calendar,
  ChevronDown,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const topNavItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/gallery', label: 'Gallery', icon: Image },
  { to: '/admin/staff', label: 'Staff', icon: Users },
  { to: '/admin/alumni', label: 'Alumni', icon: GraduationCap },
];

const bottomNavItems = [
  { to: '/admin/files', label: 'Files', icon: FileText },
  { to: '/admin/admission-eligibility', label: 'Admission Eligibility', icon: ClipboardCheck },
  { to: '/admin/fee-structure', label: 'Fee Structure', icon: IndianRupee },
  { to: '/admin/admission-enquiries', label: 'Admission Enquiries', icon: ClipboardList, badgeKey: 'admission' },
  { to: '/admin/general-enquiries', label: 'General Enquiries', icon: Mail, badgeKey: 'general' },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(
    location.pathname.startsWith('/admin/achievements')
  );
  const [newsEventsOpen, setNewsEventsOpen] = useState(
    location.pathname.startsWith('/admin/news-events')
  );
  const [newCounts, setNewCounts] = useState({ general: 0, admission: 0 });

  useEffect(() => {
    if (location.pathname.startsWith('/admin/achievements')) {
      setAchievementsOpen(true);
    }
    if (location.pathname.startsWith('/admin/news-events')) {
      setNewsEventsOpen(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    let mounted = true;
    const fetchCounts = async () => {
      try {
        const [gRes, aRes] = await Promise.all([
          api.get('/admin/general-enquiries'),
          api.get('/admin/admission-enquiries'),
        ]);
        if (mounted) {
          setNewCounts({
            general: (gRes.data?.data || []).filter((i) => i.status === 'new').length,
            admission: (aRes.data?.data || []).filter((i) => i.status === 'new').length,
          });
        }
      } catch {
        // Ignore badge fetch errors
      }
    };
    fetchCounts();
    const interval = setInterval(fetchCounts, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#17344E] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <img
              src="/logo.webp"
              alt="Stracey Logo"
              decoding="async"
              className="w-8 h-8 rounded-lg object-cover bg-white"
            />
            <div>
              <span className="font-bold text-sm tracking-wide block leading-tight">STRACEY ADMIN</span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {topNavItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                  ? 'bg-[#C9A66B] text-[#17344E] font-semibold shadow-xs'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}

          {/* Expandable Achievements Menu */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setAchievementsOpen((prev) => !prev)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${location.pathname.startsWith('/admin/achievements')
                ? 'bg-white/10 text-white'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
            >
              <span className="flex items-center gap-3">
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Achievements</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${achievementsOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {achievementsOpen && (
              <div className="pl-7 space-y-1">
                {[
                  { to: '/admin/achievements/academic', label: 'Academic Achievements' },
                  { to: '/admin/achievements/cultural', label: 'Cultural Achievements' },
                  { to: '/admin/achievements/sports', label: 'Sports Achievements' },
                ].map((sub) => (
                  <NavLink
                    key={sub.to}
                    to={sub.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `block px-3 py-2 rounded-lg text-xs font-medium transition-colors ${isActive
                        ? 'bg-[#C9A66B] text-[#17344E] font-semibold shadow-xs'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    {sub.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
          {/* Expandable News & Events Management Menu */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setNewsEventsOpen((prev) => !prev)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                location.pathname.startsWith('/admin/news-events')
                  ? 'bg-white/10 text-white'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Newspaper className="w-4 h-4 shrink-0" />
                <span className="truncate">News &amp; Events</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  newsEventsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {newsEventsOpen && (
              <div className="pl-7 space-y-1 transition-all duration-200">
                {[
                  { to: '/admin/news-events/news', label: 'News Management', icon: Newspaper },
                  { to: '/admin/news-events/events', label: 'Events Management', icon: CalendarDays },
                  { to: '/admin/news-events/announcements', label: 'Announcements Management', icon: Megaphone },
                  { to: '/admin/news-events/calendar', label: 'Calendar Management', icon: Calendar },
                ].map(({ to, label, icon: SubIcon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-[#C9A66B] text-[#17344E] font-semibold shadow-xs'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <SubIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>

          {bottomNavItems.map(({ to, label, icon: Icon, badgeKey }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                  ? 'bg-[#C9A66B] text-[#17344E] font-semibold shadow-xs'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {badgeKey && newCounts[badgeKey] > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white shrink-0">
                  {newCounts[badgeKey]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-semibold text-slate-800 font-sans">
              Stracey Memorial Education Society
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800 leading-tight">{admin?.name || 'Admin'}</p>
              <p className="text-xs text-slate-500">{admin?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#234E78] text-white flex items-center justify-center font-semibold text-sm">
              {(admin?.name || 'A').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
