import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Sparkles, ArrowRight, UserPlus, LogIn, ChevronRight } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BG_UNDO_ITEMS = [
  { text: 'UNDO WEIGHT', x: '4%', y: '14%', dur: 7, delay: 0, rot: -6, accent: 'bg-white/75 text-[#111315]' },
  { text: 'UNDO CALORIES', x: '64%', y: '10%', dur: 8.5, delay: 0.6, rot: 5, accent: 'bg-[#e9f5ff]/85 text-[#1d6fb8]' },
  { text: 'UNDO DISEASES', x: '12%', y: '48%', dur: 9, delay: 1.1, rot: 4, accent: 'bg-[#f1f6dc]/85 text-[#5e730d]' },
  { text: 'UNDO BAD DIET', x: '68%', y: '46%', dur: 7.5, delay: 0.4, rot: -5, accent: 'bg-white/75 text-[#111315]' },
  { text: 'UNDO BAD HABITS', x: '36%', y: '78%', dur: 8, delay: 0.9, rot: 3, accent: 'bg-[#0f1115]/80 text-[#d4f258]' },
];

export const AuthPage: React.FC = () => {
  const [explored, setExplored] = useState<boolean>(() => sessionStorage.getItem('undo_explored') === 'true');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoProfiles, setDemoProfiles] = useState<any[]>([]);

  const { loginWithToken, switchDemoUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.getDemoProfiles().then((res) => setDemoProfiles(res.profiles || [])).catch(() => {});
  }, []);

  const handleAcceptExplore = () => {
    sessionStorage.setItem('undo_explored', 'true');
    setExplored(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await api.register({ full_name: fullName, password });
        await loginWithToken(res.access_token, res.user);
        navigate('/onboarding');
      } else {
        const res = await api.login({ identifier: fullName, password });
        await loginWithToken(res.access_token, res.user);
        navigate(res.onboarding_completed ? '/dashboard' : '/onboarding');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (key: string) => {
    setError('');
    try {
      await switchDemoUser(key);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Could not start demo profile');
    }
  };

  return (
    <div
      className="relative min-h-screen overflow-hidden bg-cover bg-center"
      style={{
        backgroundImage: `url('/hero-sky.jpg'), linear-gradient(180deg, #8ec8f6 0%, #b8def9 65%, #f2f6fa 100%)`,
      }}
    >
      {/* Atmospheric tint */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-500/15 via-white/15 to-[#f2f6fa]/95 dark:from-slate-950/80 dark:via-slate-950/75 dark:to-[#0c1218]" />

      {/* GIF-like Animated Kinetic Background Layer: UNDO WEIGHT, UNDO CALORIES, UNDO DISEASES, UNDO BAD DIET, UNDO BAD HABITS */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden select-none" aria-hidden="true">
        {/* Giant faint kinetic watermark marquee */}
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ repeat: Infinity, duration: 28, ease: 'linear' }}
          className="absolute top-[28%] flex whitespace-nowrap text-6xl font-black tracking-tighter text-white/30 sm:text-8xl dark:text-white/10"
        >
          <span className="mr-16">UNDO WEIGHT • UNDO CALORIES • UNDO DISEASES • UNDO BAD DIET • UNDO BAD HABITS •</span>
          <span className="mr-16">UNDO WEIGHT • UNDO CALORIES • UNDO DISEASES • UNDO BAD DIET • UNDO BAD HABITS •</span>
        </motion.div>

        <motion.div
          animate={{ x: ['-50%', '0%'] }}
          transition={{ repeat: Infinity, duration: 34, ease: 'linear' }}
          className="absolute top-[60%] flex whitespace-nowrap text-5xl font-black tracking-tighter text-[#111315]/10 sm:text-7xl dark:text-sky-200/10"
        >
          <span className="mr-16">UNDO BAD HABITS • UNDO BAD DIET • UNDO DISEASES • UNDO CALORIES • UNDO WEIGHT •</span>
          <span className="mr-16">UNDO BAD HABITS • UNDO BAD DIET • UNDO DISEASES • UNDO CALORIES • UNDO WEIGHT •</span>
        </motion.div>

        {/* Floating GIF-style kinetic pills */}
        {BG_UNDO_ITEMS.map((item) => (
          <motion.div
            key={item.text}
            style={{ left: item.x, top: item.y }}
            animate={{
              y: [0, -18, 6, -12, 0],
              x: [0, 12, -8, 10, 0],
              rotate: [item.rot, item.rot + 3, item.rot - 3, item.rot],
              scale: [1, 1.05, 0.98, 1.04, 1],
            }}
            transition={{ repeat: Infinity, duration: item.dur, delay: item.delay, ease: 'easeInOut' }}
            className={`absolute hidden rounded-full px-5 py-2.5 text-xs font-black tracking-wider shadow-lg backdrop-blur-md sm:inline-flex items-center gap-2 ${item.accent}`}
          >
            <span className="h-2 w-2 rounded-full bg-[#8ca91e]" />
            {item.text}
          </motion.div>
        ))}
      </div>

      {/* Top Floating Pill Navbar */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-5">
        <header className="mx-auto flex max-w-4xl items-center justify-between rounded-full bg-white/95 px-4 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-md dark:bg-[#141c24]/95">
          <Link to="/welcome" className="flex items-center gap-2 pl-2">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="4.5" r="2.2" fill="#8ca91e" />
              <circle cx="14" cy="23.5" r="2.2" fill="#8ca91e" />
              <circle cx="4.5" cy="14" r="2.2" fill="#8ca91e" />
              <circle cx="23.5" cy="14" r="2.2" fill="#8ca91e" />
              <circle cx="7.4" cy="7.4" r="2" fill="#8ca91e" />
              <circle cx="20.6" cy="7.4" r="2" fill="#8ca91e" />
              <circle cx="7.4" cy="20.6" r="2" fill="#8ca91e" />
              <circle cx="20.6" cy="20.6" r="2" fill="#8ca91e" />
              <circle cx="14" cy="14" r="2.4" fill="#8ca91e" />
            </svg>
            <span className="text-sm font-extrabold tracking-tight text-[#111315] dark:text-white">UNDO</span>
          </Link>

          <span className="hidden text-xs font-semibold text-slate-600 sm:inline dark:text-slate-300">
            Your Health. Your Limits. Your Way.
          </span>

          <Link
            to="/welcome"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1115] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#23272f]"
          >
            <span>Explore Overview</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </header>
      </div>

      {/* Main Content: Either Initial "Wanna UNDO Something?" Gate OR Login Credentials */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-84px)] max-w-5xl items-center justify-center px-4 py-8">
        <AnimatePresence mode="wait">
          {!explored ? (
            <motion.div
              key="undo-gate"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-xl rounded-[32px] border border-white/80 bg-white/90 p-8 text-center shadow-[0_24px_60px_rgba(15,23,42,0.16)] backdrop-blur-lg sm:p-12 dark:border-slate-700/70 dark:bg-[#141c24]/92"
            >
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 2.2 }}
                className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-[#f1f6dc] px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#5e730d]"
              >
                <Sparkles className="h-4 w-4" />
                UNDO • PERSONALIZED HEALTHCARE
              </motion.div>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#111315] sm:text-5xl dark:text-white">
                Wanna{' '}
                <span className="font-editorial text-5xl font-normal italic text-[#3b9ae8] sm:text-6xl">
                  UNDO
                </span>{' '}
                Something?
              </h1>

              <p className="mt-3 text-base font-medium text-slate-600 dark:text-slate-300">
                Click yes to explore
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-bold">
                {['UNDO WEIGHT', 'UNDO CALORIES', 'UNDO DISEASES', 'UNDO BAD DIET', 'UNDO BAD HABITS'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#f2f6fa] px-3 py-1 text-slate-700 dark:bg-[#1b2530] dark:text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-8">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleAcceptExplore}
                  className="inline-flex items-center gap-3 rounded-full bg-[#0f1115] px-10 py-4 text-base font-extrabold text-white shadow-xl transition hover:bg-[#23272f] dark:bg-[#8ca91e] dark:text-[#0f1115]"
                >
                  <span>Yes, Explore UNDO</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8ca91e] text-[#0f1115] dark:bg-[#0f1115] dark:text-white">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="login-cards"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="w-full space-y-6"
            >
              <div className="text-center">
                <h1 className="text-3xl font-bold tracking-tight text-[#111315] sm:text-5xl dark:text-white">
                  Healthcare That{' '}
                  <span className="font-editorial text-4xl font-normal italic sm:text-6xl">
                    Understands
                  </span>{' '}
                  You.
                </h1>
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sign in with your Name & Password to open your personal health details and daily plan.
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="undo-card bg-white/95 p-6 backdrop-blur-md sm:p-8 dark:bg-[#141c24]/95">
                  <div className="mb-6 flex rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition ${
                        mode === 'login' ? 'bg-white text-[#111315] shadow-xs dark:bg-[#8ca91e] dark:text-[#0f1115]' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <LogIn className="h-4 w-4" /> Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('register')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition ${
                        mode === 'register' ? 'bg-white text-[#111315] shadow-xs dark:bg-[#8ca91e] dark:text-[#0f1115]' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <UserPlus className="h-4 w-4" /> New User
                    </button>
                  </div>

                  <h2 className="text-2xl font-bold text-[#111315] dark:text-white">
                    {mode === 'login' ? 'Welcome Back to UNDO' : 'Create Your UNDO Account'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {mode === 'login'
                      ? 'Enter your name (or email) and password to continue.'
                      : 'Enter your name and password — next you will answer a few quick health questions.'}
                  </p>

                  {error && (
                    <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-200">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {mode === 'login' ? 'Your Name or Email' : 'Your Name'}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Ananya Krishnan"
                        className="undo-input"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                      <input
                        type="password"
                        required
                        minLength={4}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password (min 4 characters)"
                        className="undo-input"
                      />
                    </div>

                    <button type="submit" disabled={submitting} className="undo-btn-primary w-full py-3.5">
                      {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In to UNDO' : 'Continue to My Health Details'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>

                  <div className="mt-5 flex items-start gap-2 rounded-2xl bg-[#eaf3fc] p-3 text-xs text-[#1d5e99] dark:bg-sky-950/40 dark:text-sky-200">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Passwords are salted & hashed. After signing up, your personal health details window opens automatically and then takes you to your Homepage.
                    </span>
                  </div>
                </div>

                {/* Instant Demo Patients */}
                <div className="undo-card bg-white/95 p-6 backdrop-blur-md sm:p-8 dark:bg-[#141c24]/95">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8ca91e] uppercase">
                    <Sparkles className="h-4 w-4" />
                    Instant Demonstration Mode
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#111315] dark:text-white">
                    Try a Synthetic Patient Profile
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Jump directly into any of our 5 synthetic profiles to compare workouts, food ratings, and schedules.
                  </p>

                  <div className="mt-5 space-y-3">
                    {demoProfiles.map((dp) => (
                      <button
                        key={dp.demo_key}
                        onClick={() => handleDemo(dp.demo_key)}
                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f6f9fc] p-4 text-left transition hover:border-[#3b9ae8] hover:bg-white dark:border-slate-700 dark:bg-[#1b2530]"
                      >
                        <div>
                          <div className="font-bold text-[#111315] dark:text-white">{dp.full_name}</div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">{dp.subtitle}</div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#3b9ae8]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
