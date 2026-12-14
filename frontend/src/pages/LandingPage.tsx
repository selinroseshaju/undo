import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  ArrowRight,
  Stethoscope,
  Dumbbell,
  Utensils,
  CalendarClock,
  Bot,
  History,
  Sparkles,
  Moon,
  Sun,
  ChevronDown,
  TrendingUp,
} from 'lucide-react';
import { HeroPipelineAnim } from '../components/HeroPipelineAnim';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: Stethoscope, title: 'AI Diagnosis Recognition', desc: 'Upload PDFs or report photos for OCR extraction, simple English explanations, and doctor-clarification questions.' },
  { icon: Dumbbell, title: 'My Body, My Workout', desc: 'MET-based calorie & duration ranges tailored to your joints, pregnancy stage, age, and clinician limits.' },
  { icon: Utensils, title: 'Can I Eat This?', desc: 'Instant GREEN, YELLOW, or RED food suitability checks including Indian & everyday meals tailored to your labs.' },
  { icon: CalendarClock, title: 'Guilt-Free Daily Planner', desc: 'Schedules exercise, meals, hydration, and rest around your actual work hours — skip or swap without guilt.' },
  { icon: Bot, title: 'UNDO AI Health Assistant', desc: 'Report knee pain or a 10-minute window in chat and watch your entire plan adapt safely.' },
  { icon: History, title: 'UNDO Health History', desc: 'Undo accidental preference edits while preserving an auditable, non-destructive clinical record trail.' },
];

const SegmentedArc: React.FC<{ activeSegments?: number; color?: string }> = ({
  activeSegments = 18,
  color = '#ea580c',
}) => {
  const total = 24;
  return (
    <svg viewBox="0 0 180 100" className="mx-auto mt-3 w-44">
      {Array.from({ length: total }).map((_, idx) => {
        const angleDeg = -180 + (idx / (total - 1)) * 180;
        const rad = (angleDeg * Math.PI) / 180;
        const r1 = 62;
        const r2 = 78;
        const x1 = 90 + r1 * Math.cos(rad);
        const y1 = 88 + r1 * Math.sin(rad);
        const x2 = 90 + r2 * Math.cos(rad);
        const y2 = 88 + r2 * Math.sin(rad);
        const active = idx < activeSegments;
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={active ? color : '#e2e8f0'}
            strokeWidth="4"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};

export const LandingPage: React.FC = () => {
  const [demoProfiles, setDemoProfiles] = useState<any[]>([]);
  const [selectedPreview, setSelectedPreview] = useState('young_adult_diabetes');
  const { switchDemoUser, darkMode, toggleDarkMode, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.getDemoProfiles().then((res) => setDemoProfiles(res.profiles || [])).catch(() => {});
  }, []);

  const handleTryDemo = async (demoKey: string) => {
    await switchDemoUser(demoKey);
    navigate('/dashboard');
  };

  const previewProfile = demoProfiles.find((d) => d.demo_key === selectedPreview) || demoProfiles[0];

  return (
    <div className="min-h-screen bg-[#f2f6fa] text-[#111315] dark:bg-[#0c1218] dark:text-slate-100">
      {/* Sky & Clouds Hero Section matching Convix reference aesthetic */}
      <section className="relative overflow-hidden pb-16">
        {/* Background Sky Photo + Soft Atmospheric Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('/hero-sky.jpg'), linear-gradient(180deg, #8ec8f6 0%, #b8def9 55%, #eef6fc 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-sky-400/10 via-transparent to-[#f2f6fa] dark:from-slate-950/70 dark:to-[#0c1218]" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          {/* Floating White Pill Navbar */}
          <header className="mx-auto flex max-w-4xl items-center justify-between rounded-full bg-white/95 px-4 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-md dark:bg-[#141c24]/95">
            <Link to="/" className="flex items-center gap-2 pl-2">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="4.5" r="2.2" fill="#ea580c" />
                <circle cx="14" cy="23.5" r="2.2" fill="#ea580c" />
                <circle cx="4.5" cy="14" r="2.2" fill="#ea580c" />
                <circle cx="23.5" cy="14" r="2.2" fill="#ea580c" />
                <circle cx="7.4" cy="7.4" r="2" fill="#ea580c" />
                <circle cx="20.6" cy="7.4" r="2" fill="#ea580c" />
                <circle cx="7.4" cy="20.6" r="2" fill="#ea580c" />
                <circle cx="20.6" cy="20.6" r="2" fill="#ea580c" />
                <circle cx="14" cy="14" r="2.4" fill="#ea580c" />
              </svg>
              <span className="text-sm font-extrabold tracking-tight text-[#111315] dark:text-white">UNDO</span>
            </Link>

            <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-700 md:flex dark:text-slate-200">
              <a href="#" className="flex items-center gap-1.5 text-[#111315] dark:text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[#111315] dark:bg-white" /> Home
              </a>
              <a href="#explore-undo" className="hover:text-[#111315] dark:hover:text-white">Features</a>
              <a href="#demo-profiles" className="hover:text-[#111315] dark:hover:text-white">Demo Profiles</a>
              <Link to={user ? '/diagnosis' : '/auth'} className="text-[#ea580c]">Modules</Link>
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleDarkMode}
                className="rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ea580c] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#d94d05]"
              >
                <span>{user ? 'Open Dashboard' : 'Get Started'}</span>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/25">
                  <ChevronRight className="h-3 w-3" />
                </span>
              </Link>
            </div>
          </header>

          {/* Hero Centered Content */}
          <div className="mx-auto mt-12 max-w-3xl text-center sm:mt-16">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-xs dark:bg-[#141c24]/90 dark:text-slate-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#ea580c]" />
              <span>UNDO • Personalized AI Healthcare</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="mt-5 text-4xl font-bold tracking-tight text-[#111315] sm:text-6xl dark:text-white"
            >
              Healthcare That{' '}
              <span className="font-editorial text-5xl font-normal italic sm:text-7xl">
                Understands
              </span>{' '}
              <br className="hidden sm:inline" />
              You.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="mx-auto mt-4 max-w-xl text-sm font-medium text-slate-700 sm:text-base dark:text-slate-200"
            >
              Your condition is unique. Your lifestyle is unique. Your healthcare plan should be too.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                to={user ? '/onboarding' : '/auth'}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0f1115] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:scale-[1.02] hover:bg-[#23272f]"
              >
                <span>GET STARTED</span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </Link>
              <a
                href="#explore-undo"
                className="inline-flex items-center gap-2 rounded-full bg-white/90 px-6 py-3.5 text-sm font-bold text-[#111315] shadow-md backdrop-blur-sm transition hover:bg-white"
              >
                EXPLORE UNDO
              </a>
            </motion.div>
          </div>

          {/* Overlapping Light Metric Preview Card matching bottom of Image 2 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="mx-auto mt-12 max-w-4xl rounded-[28px] border border-white/80 bg-[#f6f6f4]/95 p-4 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur-md sm:p-6 dark:border-slate-700/60 dark:bg-[#141c24]/95"
          >
            <div className="grid gap-4 md:grid-cols-3">
              {/* Left Metric Card */}
              <div className="rounded-2xl bg-white p-5 shadow-xs dark:bg-[#1b2530]">
                <div className="text-xs font-semibold">
                  <span className="text-[#ea580c]">Safe Activity</span>{' '}
                  <span className="text-slate-500">This Week</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-3xl font-extrabold text-[#111315] dark:text-white">
                    {previewProfile ? `${previewProfile.available_minutes}m` : '20m'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                    <TrendingUp className="h-3 w-3" /> Tailored
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">Adaptive daily target</div>
                <div className="mt-3 text-center text-[11px] font-medium text-slate-500">Safety Plan Match</div>
                <SegmentedArc activeSegments={19} color="#ea580c" />
              </div>

              {/* Center Interactive Selector Card */}
              <div className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-xs dark:bg-[#1b2530]">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500">Preview patient profile</label>
                  <div className="relative mt-1.5">
                    <select
                      value={selectedPreview}
                      onChange={(e) => setSelectedPreview(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-8 text-xs font-bold text-[#111315] focus:border-[#3b9ae8] focus:outline-none dark:border-slate-700 dark:bg-[#141c24] dark:text-white"
                    >
                      {demoProfiles.map((dp) => (
                        <option key={dp.demo_key} value={dp.demo_key}>
                          {dp.full_name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div className="mt-3">
                  <div className="text-[11px] font-medium text-slate-500">Active condition context</div>
                  <div className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                    {previewProfile?.subtitle || 'Personalized condition & ability rules'}
                  </div>
                </div>

                <button
                  onClick={() => handleTryDemo(selectedPreview)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0f1115] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#23272f] dark:bg-[#8ca91e] dark:text-[#0f1115]"
                >
                  Open This Profile <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Right Metric Card */}
              <div className="rounded-2xl bg-white p-5 shadow-xs dark:bg-[#1b2530]">
                <div className="text-xs font-semibold">
                  <span className="text-[#ea580c]">Safety Guardrails</span>{' '}
                  <span className="text-slate-500">active</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-3xl font-extrabold text-[#111315] dark:text-white">6</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Connected Modules
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">Syncs diagnosis, food & workout</div>
                <div className="mt-3 text-center text-[11px] font-medium text-slate-500">Clinical Rule Coverage</div>
                <SegmentedArc activeSegments={22} color="#8ca91e" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pipeline Visual */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <HeroPipelineAnim />
      </section>

      {/* Instant Hackathon Demo Profiles */}
      <section id="demo-profiles" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="undo-card p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#8ca91e] uppercase">
            <Sparkles className="h-4 w-4" />
            Hackathon Interactive Demo Mode
          </div>
          <h2 className="mt-1 text-2xl font-bold text-[#111315] dark:text-white">
            Compare 5 Real-World Patient Profiles in One Click
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Synthetic patient datasets showing how UNDO generates visibly different exercises, food ratings, and schedules for each person.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {demoProfiles.map((dp) => (
              <button
                key={dp.demo_key}
                onClick={() => handleTryDemo(dp.demo_key)}
                className="flex flex-col justify-between rounded-[20px] border border-slate-200/80 bg-[#f6f9fc] p-4 text-left transition hover:border-[#3b9ae8] hover:bg-white hover:shadow-md dark:border-slate-700 dark:bg-[#1b2530]"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#e6f2ff] px-2.5 py-0.5 text-[10px] font-bold text-[#1d6fb8] uppercase dark:bg-sky-950 dark:text-sky-200">
                    {dp.population_category.replace('_', ' ')}
                  </span>
                  <div className="mt-2 font-bold text-[#111315] dark:text-white">{dp.full_name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{dp.subtitle}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#8ca91e]">
                  Launch Profile <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Six Connected Features */}
      <section id="explore-undo" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-[#111315] dark:text-white">Six Connected Healthcare Modules</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Every update to your condition, schedule, or mobility automatically re-evaluates the rest of your plan.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="undo-card p-6">
                <div className="mb-4 inline-flex rounded-2xl bg-[#e9f4ff] p-3 text-[#3b9ae8] dark:bg-sky-950 dark:text-sky-300">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-[#111315] dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-slate-200/80 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        UNDO — "Your Health. Your Limits. Your Way." • Educational & lifestyle personalization companion. Does not diagnose disease or replace licensed clinicians.
      </footer>
    </div>
  );
};
