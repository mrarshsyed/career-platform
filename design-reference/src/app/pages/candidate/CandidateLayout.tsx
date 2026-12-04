import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Search,
  Bell,
  Inbox,
  Menu,
  X,
  Home,
  Briefcase,
  FileText,
  TrendingUp,
  Bot,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Edit3,
  LayoutDashboard,
} from 'lucide-react';

const navItems = [
  { label: 'Career Home', to: '/candidate/home', icon: Home },
  { label: 'Opportunities', to: '/candidate/opportunities', icon: Briefcase },
  { label: 'Applications', to: '/candidate/applications', icon: FileText },
  { label: 'Grow', to: '/candidate/grow', icon: TrendingUp },
  { label: 'Career Agent', to: '/candidate/assistant', icon: Bot },
];

export function CandidateLayout() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    setAvatarOpen(false);
    navigate('/candidate/signin');
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Top Nav */}
      <header className="sticky top-0 z-50 h-16 bg-white border-b border-neutral-200 shadow-sm">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-4">

          {/* Left: Logo */}
          <NavLink to="/candidate/home" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-sm text-neutral-900 tracking-tight">CareerAI</span>
              <span className="text-[10px] text-neutral-400 font-medium tracking-wide uppercase">Career OS</span>
            </div>
          </NavLink>

          {/* Center: Desktop Nav */}
          <nav className="hidden md:flex items-center gap-0.5 relative">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative px-3.5 py-2 text-sm font-medium rounded-lg transition-colors duration-150 ${
                    isActive
                      ? 'text-primary-700 bg-primary-50'
                      : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-pill"
                        className="absolute bottom-1 left-3 right-3 h-0.5 bg-primary-600 rounded-full"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Global Search */}
            <button className="w-9 h-9 hidden md:flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors">
              <Search className="w-4 h-4" />
            </button>

            {/* Career Inbox */}
            <button
              onClick={() => navigate('/candidate/inbox')}
              className="relative w-9 h-9 hidden md:flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
              title="Career Inbox"
            >
              <Inbox className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-ai-500 rounded-full" />
            </button>

            {/* Notifications */}
            <button
              onClick={() => navigate('/candidate/notifications')}
              className="relative w-9 h-9 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error-500 rounded-full" />
            </button>

            {/* Avatar dropdown */}
            <div ref={avatarRef} className="relative ml-1">
              <button
                onClick={() => setAvatarOpen(v => !v)}
                className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-neutral-100 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-sm">
                  <span className="text-xs font-bold text-white">SC</span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${avatarOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {avatarOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-full mt-2 w-60 bg-white rounded-xl shadow-xl border border-neutral-150 py-1.5 z-50"
                    style={{ boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }}
                  >
                    <div className="px-4 py-3 border-b border-neutral-100">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-sm shrink-0">
                          <span className="text-sm font-bold text-white">SC</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-neutral-900 truncate">Sarah Chen</p>
                          <p className="text-xs text-neutral-500 truncate">sarah.chen@email.com</p>
                        </div>
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => { setAvatarOpen(false); navigate('/candidate/profile'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        <User className="w-4 h-4 text-neutral-400 shrink-0" />
                        My Career Profile
                      </button>
                      <button
                        onClick={() => { setAvatarOpen(false); navigate('/candidate/profile/edit'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        <Edit3 className="w-4 h-4 text-neutral-400 shrink-0" />
                        Edit Profile
                      </button>
                      <button
                        onClick={() => { setAvatarOpen(false); navigate('/candidate/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        <Settings className="w-4 h-4 text-neutral-400 shrink-0" />
                        Account Settings
                      </button>
                    </div>

                    <div className="border-t border-neutral-100 pt-1">
                      <button
                        onClick={() => { setAvatarOpen(false); navigate('/dashboard'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-neutral-400 shrink-0" />
                        Switch to Admin View
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-error-600 hover:bg-error-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100 transition-colors ml-1"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-neutral-200 shadow-lg z-40"
            >
              <nav className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                          isActive
                            ? 'bg-primary-50 text-primary-700 font-semibold'
                            : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
                <div className="border-t border-neutral-100 mt-1 pt-1 flex gap-2">
                  <button
                    onClick={() => { setMobileOpen(false); navigate('/candidate/inbox'); }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm text-neutral-600 hover:bg-neutral-100 transition-colors"
                  >
                    <Inbox className="w-4 h-4" />
                    Inbox
                  </button>
                  <button
                    onClick={() => { setMobileOpen(false); navigate('/candidate/notifications'); }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm text-neutral-600 hover:bg-neutral-100 transition-colors"
                  >
                    <Bell className="w-4 h-4" />
                    Notifications
                  </button>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Page content */}
      <Outlet />
    </div>
  );
}
