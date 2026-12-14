import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Activity,
  MessageSquare,
  Calendar,
  Bell,
  Settings,
  LogOut,
  Info,
  Stethoscope,
  Dumbbell,
  Library,
  UtensilsCrossed,
  Clock,
  Pill,
  History,
  Compass,
  Menu,
  X,
  Search,
  Sparkles,
  Moon,
  Sun,
  Type,
  Users,
  Bot,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { DemoWalkthrough } from './DemoWalkthrough';

const RAIL_PRIMARY = [
  { label: 'Dashboard', to: '/dashboard', icon: Home },
  { label: 'Exercise & Activity', to: '/exercise-planner', icon: Activity },
  { label: 'UNDO AI Assistant', to: '/assistant', icon: MessageSquare },
  { label: 'Appointments & Routine', to: '/appointments', icon: Calendar },
];

const RAIL_SECONDARY = [
  { label: 'Medications', to: '/medications', icon: Bell },
  { label: 'Settings & Privacy', to: '/settings', icon: Settings },
];

const ALL_MODULES = [
  { label: 'Dashboard', to: '/dashboard', icon: Home },
  { label: 'Diagnosis Recognition', to: '/diagnosis', icon: Stethoscope },
  { label: 'Personal Onboarding', to: '/onboarding', icon: Compass },
  { label: 'Health Profile', to: '/profile', icon: Info },
  { label: 'Exercise Planner', to: '/exercise-planner', icon: Dumbbell },
  { label: 'Exercise Library', to: '/exercises', icon: Library },
  { label: 'Food Analyzer', to: '/food-analyzer', icon: UtensilsCrossed },
  { label: 'Diet Planner', to: '/diet-planner', icon: Calendar },
  { label: 'Daily Routine', to: '/routine', icon: Clock },
  { label: 'Doctor Appointments', to: '/appointments', icon: Calendar },
  { label: 'Medication Reminders', to: '/medications', icon: Pill },
  { label: 'UNDO AI Assistant', to: '/assistant', icon: Bot },
  { label: 'UNDO Health History', to: '/history', icon: History },
  { label: 'Settings & Privacy', to: '/settings', icon: Settings },
];

const DotLogo: React.FC<{ color?: string }> = ({ color = '#8ca91e' }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <circle cx="14" cy="4.5" r="2.2" fill={color} />
    <circle cx="14" cy="23.5" r="2.2" fill={color} />
    <circle cx="4.5" cy="14" r="2.2" fill={color} />
    <circle cx="23.5" cy="14" r="2.2" fill={color} />
    <circle cx="7.4" cy="7.4" r="2" fill={color} />
    <circle cx="20.6" cy="7.4" r="2" fill={color} />
    <circle cx="7.4" cy="20.6" r="2" fill={color} />
    <circle cx="20.6" cy="20.6" r="2" fill={color} />
    <circle cx="14" cy="14" r="2.6" fill={color} />
  </svg>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, darkMode, largeText, toggleDarkMode, toggleLargeText, switchDemoUser, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [medReminders, setMedReminders] = useState<any[]>([]);
  const [apptReminders, setApptReminders] = useState<any[]>([]);
  const [reminderToastDismissed, setReminderToastDismissed] = useState(false);
  const [demoProfiles, setDemoProfiles] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const loadReminders = () => {
    Promise.all([api.getMedications(), api.getAppointments()])
      .then(([mRes, aRes]) => {
        setMedReminders(mRes.medications || []);
        setApptReminders((aRes.appointments || []).filter((a: any) => a.status === 'upcoming' && a.reminder_enabled));
      })
      .catch(() => {});
  };

  useEffect(() => {
    api.getDemoProfiles().then((res) => setDemoProfiles(res.profiles || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadReminders();
    }
  }, [user?.id, location.pathname]);

  const pendingMedSlots = medReminders.flatMap((m) =>
    (m.scheduled_times || [])
      .filter((t: string) => !m.taken_today?.[t])
      .map((t: string) => ({ id: m.id, name: m.medication_name, dosage: m.dosage, time: t, instructions: m.instructions }))
  );
  const totalReminderCount = pendingMedSlots.length + apptReminders.length;

  const handleDemoSwitch = async (demoKey: string) => {
    if (!demoKey) return;
    await switchDemoUser(demoKey);
    navigate('/dashboard');
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim().toLowerCase();
    if (!q) return;
    if (q.includes('food') || q.includes('banana') || q.includes('mango') || q.includes('eat') || q.includes('diet')) {
      navigate('/food-analyzer');
    } else if (q.includes('exercise') || q.includes('workout') || q.includes('jump') || q.includes('walk')) {
      navigate('/exercise-planner');
    } else if (q.includes('med') || q.includes('pill')) {
      navigate('/medications');
    } else if (q.includes('appoint') || q.includes('doctor')) {
      navigate('/appointments');
    } else if (q.includes('undo') || q.includes('history')) {
      navigate('/history');
    } else if (q.includes('chat') || q.includes('ai')) {
      navigate('/assistant');
    } else {
      navigate('/diagnosis');
    }
    setSearchTerm('');
  };

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#f2f6fa] text-[#111315] dark:bg-[#0c1218] dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Slim White Icon Sidebar matching reference */}
        <aside className="sticky top-0 z-30 hidden h-screen w-[76px] shrink-0 flex-col items-center justify-between border-r border-slate-200/70 bg-white py-5 lg:flex dark:border-slate-800 dark:bg-[#111820]">
          <div className="flex flex-col items-center gap-6">
            <Link to="/dashboard" title="UNDO Home" className="transition hover:scale-105">
              <DotLogo />
            </Link>

            <button
              onClick={() => setDrawerOpen(true)}
              title="All UNDO Modules (16 Pages)"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav className="flex flex-col items-center gap-3">
              {RAIL_PRIMARY.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                      active
                        ? 'bg-[#8ca91e] text-white shadow-[0_6px_16px_rgba(140,169,30,0.38)]'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </Link>
                );
              })}
            </nav>

            <div className="h-px w-8 bg-slate-200 dark:bg-slate-800" />

            <nav className="flex flex-col items-center gap-3">
              {RAIL_SECONDARY.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                      active
                        ? 'bg-[#8ca91e] text-white shadow-[0_6px_16px_rgba(140,169,30,0.38)]'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              title="Exit / Sign Out"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <LogOut className="h-5 w-5" />
            </button>

            <Link
              to="/history"
              title="UNDO Health History & Audit"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                location.pathname === '/history'
                  ? 'bg-[#8ca91e] text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Info className="h-5 w-5" />
            </Link>

            <Link
              to="/profile"
              title={`${user?.full_name || 'Profile'} — View Health Profile`}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#3b9ae8] to-[#8ca91e] text-xs font-extrabold text-white shadow-sm ring-2 ring-white dark:ring-slate-800"
            >
              {initials}
            </Link>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Clean Top Bar matching screenshot header */}
          <header className="sticky top-0 z-20 bg-[#f2f6fa]/90 px-4 pt-4 pb-3 backdrop-blur-md sm:px-8 dark:bg-[#0c1218]/90">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setDrawerOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-xs lg:hidden dark:bg-[#141c24] dark:text-slate-200"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-extrabold tracking-tight text-[#111315] sm:text-2xl dark:text-white">
                      Hi, {user?.full_name?.split(' ')[0] || 'Friend'}!
                    </span>
                    {user?.is_demo && (
                      <span className="rounded-full bg-[#e6f2ff] px-2.5 py-0.5 text-[11px] font-bold text-[#1d6fb8] dark:bg-sky-950 dark:text-sky-200">
                        Demo Mode
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Let's look at your daily health & personalized care overview.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
                  <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search for healthy metrics, foods..."
                    className="w-64 rounded-full border border-slate-200/70 bg-white py-2.5 pr-4 pl-10 text-xs font-medium text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-[#3b9ae8] focus:outline-none dark:border-slate-700 dark:bg-[#141c24] dark:text-slate-100"
                  />
                </form>

                {demoProfiles.length > 0 && (
                  <div className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-2 shadow-xs xl:flex dark:border-slate-700 dark:bg-[#141c24]">
                    <Users className="h-3.5 w-3.5 text-[#8ca91e]" />
                    <select
                      aria-label="Switch demo patient"
                      value={user?.demo_key || ''}
                      onChange={(e) => handleDemoSwitch(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
                    >
                      <option value="" disabled className="dark:bg-[#141c24]">
                        Switch Demo Patient...
                      </option>
                      {demoProfiles.map((dp) => (
                        <option key={dp.demo_key} value={dp.demo_key} className="dark:bg-[#141c24]">
                          {dp.full_name} ({dp.population_category.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  onClick={() => setWalkthroughOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1115] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#23272f] dark:bg-[#8ca91e] dark:text-[#0f1115]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#d4f258] dark:text-[#0f1115]" />
                  <span>Demo Guide</span>
                </button>

                {/* Live Reminders Notification Bell */}
                <div className="relative">
                  <button
                    onClick={() => setRemindersOpen(!remindersOpen)}
                    title="View Active Reminders"
                    className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#141c24] dark:text-slate-200"
                    aria-label="Reminders"
                  >
                    <Bell className="h-4 w-4" />
                    {totalReminderCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ea580c] px-1 text-[10px] font-extrabold text-white">
                        {totalReminderCount}
                      </span>
                    )}
                  </button>

                  {remindersOpen && (
                    <div className="absolute right-0 z-40 mt-2 w-80 rounded-[22px] border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-[#141c24]">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                        <span className="text-xs font-extrabold text-[#111315] dark:text-white">
                          Active Reminders ({totalReminderCount})
                        </span>
                        <button onClick={() => setRemindersOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto text-xs">
                        {pendingMedSlots.map((pm) => (
                          <div key={`${pm.id}-${pm.time}`} className="flex items-center justify-between gap-2 rounded-xl bg-[#f6f9fc] p-2.5 dark:bg-[#1b2530]">
                            <div className="min-w-0">
                              <div className="truncate font-bold text-[#111315] dark:text-white">
                                💊 {pm.name} ({pm.dosage})
                              </div>
                              <div className="text-[11px] text-slate-500">Due at {pm.time}</div>
                            </div>
                            <button
                              onClick={async () => {
                                await api.toggleMedication(pm.id, pm.time, true);
                                loadReminders();
                              }}
                              className="shrink-0 rounded-full bg-[#8ca91e] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#7b9617]"
                            >
                              Mark Taken
                            </button>
                          </div>
                        ))}

                        {apptReminders.map((a) => (
                          <Link
                            key={a.id}
                            to="/appointments"
                            onClick={() => setRemindersOpen(false)}
                            className="block rounded-xl bg-[#eaf3fc] p-2.5 dark:bg-sky-950/40"
                          >
                            <div className="font-bold text-[#1d5e99] dark:text-sky-200">
                              🩺 {a.doctor_name}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-300">
                              {a.appointment_date} at {a.appointment_time} • {a.hospital_name || 'Clinic'}
                            </div>
                          </Link>
                        ))}

                        {totalReminderCount === 0 && (
                          <div className="py-4 text-center text-slate-500">
                            All reminders for right now are complete!
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        <Link
                          to="/medications"
                          onClick={() => setRemindersOpen(false)}
                          className="flex-1 rounded-full bg-[#f2f6fa] py-1.5 text-center text-[11px] font-bold text-[#111315] hover:bg-slate-200 dark:bg-slate-800 dark:text-white"
                        >
                          + Medication
                        </Link>
                        <Link
                          to="/appointments"
                          onClick={() => setRemindersOpen(false)}
                          className="flex-1 rounded-full bg-[#0f1115] py-1.5 text-center text-[11px] font-bold text-white hover:bg-[#23272f]"
                        >
                          + Appointment
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={toggleLargeText}
                  title="Toggle larger accessible text"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/70 bg-white shadow-xs transition dark:border-slate-700 dark:bg-[#141c24] ${
                    largeText ? 'text-[#8ca91e] ring-2 ring-[#8ca91e]/40' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Type className="h-4 w-4" />
                </button>

                <button
                  onClick={toggleDarkMode}
                  title="Toggle dark mode"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-600 shadow-xs transition dark:border-slate-700 dark:bg-[#141c24] dark:text-slate-300"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Quick horizontal module pills so every feature is 1-click reachable */}
            <div className="mx-auto mt-3 flex max-w-7xl items-center gap-1.5 overflow-x-auto pb-1">
              {ALL_MODULES.map((m) => {
                const active = location.pathname === m.to;
                return (
                  <Link
                    key={m.to}
                    to={m.to}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#8ca91e] text-white shadow-xs'
                        : 'bg-white/80 text-slate-600 hover:bg-white hover:text-[#111315] dark:bg-[#141c24] dark:text-slate-300 dark:hover:bg-[#1b2630]'
                    }`}
                  >
                    {m.label}
                  </Link>
                );
              })}
            </div>
          </header>

          {/* Main Content */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 pb-20 sm:px-8">
            {/* Live Reminder Banner when pending medications or upcoming doctor reminders exist */}
            {!reminderToastDismissed && totalReminderCount > 0 && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-amber-200 bg-amber-50/95 px-4 py-2.5 text-xs text-amber-950 shadow-xs dark:border-amber-700/40 dark:bg-amber-950/40 dark:text-amber-100">
                <div className="flex flex-wrap items-center gap-2">
                  <Bell className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                  <span className="font-bold">Reminder:</span>
                  {pendingMedSlots.length > 0 && (
                    <span>
                      Take <strong>{pendingMedSlots[0].name} ({pendingMedSlots[0].dosage})</strong> at {pendingMedSlots[0].time}
                      {pendingMedSlots.length > 1 ? ` (+${pendingMedSlots.length - 1} more)` : ''}.
                    </span>
                  )}
                  {apptReminders.length > 0 && (
                    <span>
                      {pendingMedSlots.length > 0 ? ' • ' : ''}
                      Upcoming visit: <strong>{apptReminders[0].doctor_name}</strong> on {apptReminders[0].appointment_date} at {apptReminders[0].appointment_time}.
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {pendingMedSlots.length > 0 && (
                    <button
                      onClick={async () => {
                        await api.toggleMedication(pendingMedSlots[0].id, pendingMedSlots[0].time, true);
                        loadReminders();
                      }}
                      className="rounded-full bg-[#8ca91e] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#7b9617]"
                    >
                      Mark Taken
                    </button>
                  )}
                  <button
                    onClick={() => setRemindersOpen(true)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-amber-950 shadow-2xs hover:bg-amber-100"
                  >
                    View All ({totalReminderCount})
                  </button>
                  <button
                    onClick={() => setReminderToastDismissed(true)}
                    className="rounded-full p-1 text-amber-700 hover:bg-amber-200/50"
                    aria-label="Dismiss reminder banner"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Full Navigation Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/35 backdrop-blur-xs" onClick={() => setDrawerOpen(false)}>
          <div
            className="flex h-full w-72 flex-col justify-between bg-white p-5 shadow-2xl dark:bg-[#111820]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <DotLogo />
                  <div>
                    <div className="text-base font-extrabold">UNDO</div>
                    <div className="text-[10px] text-slate-500">Your Health. Your Limits. Your Way.</div>
                  </div>
                </div>
                <button onClick={() => setDrawerOpen(false)} className="rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-1">
                {ALL_MODULES.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-[#8ca91e] text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800">
              {profile?.has_gemini_key || profile?.has_openai_key ? 'External LLM Ready' : 'Local Clinical Engine Mode'}
            </div>
          </div>
        </div>
      )}

      {/* Floating UNDO AI Quick Button */}
      {location.pathname !== '/assistant' && (
        <Link
          to="/assistant"
          className="fixed right-6 bottom-6 z-30 inline-flex items-center gap-2 rounded-full bg-[#0f1115] px-5 py-3 text-sm font-bold text-white shadow-xl transition hover:scale-105 dark:bg-[#8ca91e] dark:text-[#0f1115]"
        >
          <Bot className="h-4 w-4 text-[#b8df2e] dark:text-[#0f1115]" />
          <span>Ask UNDO AI</span>
        </Link>
      )}

      <DemoWalkthrough open={walkthroughOpen} onClose={() => setWalkthroughOpen(false)} />
    </div>
  );
};
