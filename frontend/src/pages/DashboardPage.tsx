import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  ArrowRight,
  Play,
  ThumbsUp,
  Moon,
  Flame,
  MoveHorizontal,
  ChevronLeft,
  ChevronRight,
  Search,
  Stethoscope,
  CalendarDays,
  Pill,
  Bot,
  CheckCircle2,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SafetyBanner } from '../components/SafetyBanner';

const FALLBACK_COMMODITIES = [
  'Rice', 'Wheat / Chapati Flour', 'Idli / Dosa Batter', 'Puttu Flour', 'Oats',
  'Dal / Lentils', 'Eggs', 'Fish', 'Chicken', 'Paneer', 'Curd / Yogurt', 'Milk',
  'Vegetables / Sabzi', 'Spinach / Greens', 'Banana', 'Mango', 'Apple', 'Nuts / Almonds',
];

function getMealImage(meal: any): string {
  if (meal?.image) return meal.image;
  const s = (meal?.suggestion || '').toLowerCase();
  if (s.includes('oats')) return '/foods/oats.svg';
  if (s.includes('puttu')) return '/foods/puttu.svg';
  if (s.includes('fish')) return '/foods/fish.jpg';
  if (s.includes('chicken')) return '/foods/chicken.svg';
  if (s.includes('egg')) return '/foods/eggs.svg';
  if (s.includes('mango') || s.includes('banana')) return '/foods/mango_banana.svg';
  if (s.includes('idli') || s.includes('dosa')) return '/foods/breakfast.jpg';
  if (s.includes('apple') || s.includes('almond') || s.includes('nut') || s.includes('buttermilk')) return '/foods/snack.jpg';
  if (s.includes('khichdi')) return '/foods/dinner.jpg';
  if (s.includes('chapati') || s.includes('dal') || s.includes('rice')) return '/foods/lunch.jpg';
  const fallback: Record<string, string> = {
    Breakfast: '/foods/breakfast.jpg',
    'Mid-Day Snack': '/foods/snack.jpg',
    Lunch: '/foods/lunch.jpg',
    Dinner: '/foods/dinner.jpg',
  };
  return fallback[meal?.slot] || '/foods/lunch.jpg';
}

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [routine, setRoutine] = useState<any | null>(null);
  const [healthSummary, setHealthSummary] = useState<any | null>(null);
  const [conditions, setConditions] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [meds, setMeds] = useState<any[]>([]);
  const [dietPlan, setDietPlan] = useState<any | null>(null);
  const [quickFood, setQuickFood] = useState('');
  const [quickFoodRes, setQuickFoodRes] = useState<any | null>(null);
  const [rebuilding, setRebuilding] = useState(false);
  const [autoMsg, setAutoMsg] = useState('');

  const [hydrationCups, setHydrationCups] = useState<number>(11);
  const [hydrationRange, setHydrationRange] = useState<'D' | 'W' | 'M'>('D');
  const [insightIdx, setInsightIdx] = useState<number>(0);

  // Interactive Commodities / Pantry Diet Modal when clicking "Daily Plan & Food Check"
  const [pantryModalOpen, setPantryModalOpen] = useState(false);
  const [commonCommodities, setCommonCommodities] = useState<string[]>(FALLBACK_COMMODITIES);
  const [selectedCommodities, setSelectedCommodities] = useState<string[]>(['Rice', 'Dal / Lentils', 'Vegetables / Sabzi', 'Curd / Yogurt']);
  const [customCommodities, setCustomCommodities] = useState('');
  const [pantryResult, setPantryResult] = useState<any | null>(null);
  const [pantryLoading, setPantryLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState('');
  const [modalErr, setModalErr] = useState('');
  const [loggedSlots, setLoggedSlots] = useState<Record<string, boolean>>({});
  const [loggingSlot, setLoggingSlot] = useState<string | null>(null);
  const [quickMealLogged, setQuickMealLogged] = useState(false);

  const loadDashboard = async () => {
    try {
      const [r, hs, c, a, m, d] = await Promise.all([
        api.getTodayRoutine(),
        api.getHealthSummary(),
        api.getConditions(),
        api.getAppointments(),
        api.getMedications(),
        api.getDietPlan(),
      ]);
      setRoutine(r);
      setHealthSummary(hs);
      setConditions(c.conditions || []);
      setAppointments(a.appointments || []);
      setMeds(m.medications || []);
      setDietPlan(d);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDashboard();
    api.getCommonCommodities().then((r) => {
      if (r.commodities?.length) setCommonCommodities(r.commodities);
    }).catch(() => {});
  }, [user?.id]);

  const handleOpenPantryModal = async () => {
    setPantryModalOpen(true);
    setModalMsg('');
    setModalErr('');
    if (!pantryResult) {
      setPantryLoading(true);
      try {
        const res = await api.buildPantryDiet({ commodities: selectedCommodities });
        setPantryResult(res);
      } catch (err: any) {
        setModalErr(err?.message || 'Could not load diet suggestions. Please try again.');
      } finally {
        setPantryLoading(false);
      }
    }
  };

  const handleSuggestPantryDiet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setPantryLoading(true);
    setModalMsg('');
    setModalErr('');
    setLoggedSlots({});
    try {
      const extras = customCommodities.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await api.buildPantryDiet({ commodities: [...selectedCommodities, ...extras] });
      setPantryResult(res);
      const hs = await api.getHealthSummary();
      setHealthSummary(hs);
    } catch (err: any) {
      setModalErr(err?.message || 'Failed to generate diet food suggestions.');
    } finally {
      setPantryLoading(false);
    }
  };

  const handleRebuild = async () => {
    setRebuilding(true);
    try {
      await api.rebuildRoutine();
      await loadDashboard();
    } finally {
      setRebuilding(false);
    }
  };

  const handleQuickFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickFood.trim()) return;
    const res = await api.analyzeFood({ food_name: quickFood });
    setQuickFoodRes(res);
    const hs = await api.getHealthSummary();
    setHealthSummary(hs);
  };

  const handleQuickCompleteWorkout = async () => {
    const mins = healthSummary?.upgraded_workout?.total_minutes || profile?.available_exercise_minutes || 20;
    const title = primaryWorkout;
    const res = await api.logHealthActivity({
      activity_type: 'workout',
      title,
      minutes: mins,
      notes: 'Completed from Homepage',
    });
    setHealthSummary(res.health_summary);
    setAutoMsg(`Workout completed (${mins} min)! Health Part updated to ${res.health_summary.readiness_score}/100 and AI refreshed your next recommendations.`);
    await loadDashboard();
  };

  const handleQuickLogMeal = async () => {
    const nextMeal = healthSummary?.upgraded_diet?.meals?.[0] || dietPlan?.meals?.[0];
    if (!nextMeal) return;
    const res = await api.logHealthActivity({
      activity_type: 'meal',
      title: `${nextMeal.slot}: ${nextMeal.suggestion}`,
      food_rating: 'GREEN',
      notes: 'Completed from Homepage',
    });
    setHealthSummary(res.health_summary);
    setQuickMealLogged(true);
    setAutoMsg(`Meal logged (${nextMeal.slot})! Health Part updated to ${res.health_summary.readiness_score}/100 and AI refreshed your plan.`);
  };

  const exerciseItems = (routine?.items || []).filter((i: any) => i.item_type === 'exercise');
  const progress = routine?.activity_progress || { planned_minutes: 20, completed_minutes: 0, remaining_minutes: 20, completion_pct: 0 };
  const primaryWorkout = exerciseItems[0]?.title?.replace('Recommended Activity: ', '') || 'Personalized Gentle Movement';
  const litersDisplay =
    hydrationRange === 'D'
      ? (hydrationCups * 0.2).toFixed(2)
      : hydrationRange === 'W'
      ? (hydrationCups * 1.4).toFixed(1)
      : (hydrationCups * 6.0).toFixed(0);

  const carouselSlides = [
    ...(routine?.insights || []).map((ins: string, i: number) => ({
      badge: i === 0 ? 'Adaptive Insight' : 'Safety Guidance',
      text: ins,
    })),
    ...(healthSummary?.upgraded_diet?.meals || dietPlan?.meals || []).slice(0, 2).map((m: any) => ({
      badge: `AI Meal • ${m.slot} (${m.time})`,
      text: m.suggestion,
    })),
    {
      badge: 'Rest & Recovery',
      text: 'Prepare for restful sleep around ' + (profile?.sleep_time || '22:00') + ' to support recovery and blood sugar balance.',
    },
  ];
  const activeSlide = carouselSlides[insightIdx % Math.max(1, carouselSlides.length)] || {
    badge: 'Deep Sleep & Routine',
    text: 'Your personalized schedule combines safe movement, balanced meals, and restorative rest.',
  };

  const totalBars = 26;
  const completedRatio = progress.planned_minutes > 0 ? progress.completed_minutes / progress.planned_minutes : 0.65;
  const activeBars = Math.max(4, Math.round((completedRatio || 0.72) * totalBars));

  const nextWorkoutBlock = healthSummary?.upgraded_workout?.blocks?.[0];
  const nextDietMeal = healthSummary?.upgraded_diet?.meals?.[0];

  return (
    <div className="space-y-5">
      {/* Top Action Strip with Current Condition & REBUILD MY PLAN */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-white px-5 py-3.5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] dark:bg-[#141c24]">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[#eaf3fc] px-3 py-1 font-bold text-[#2574bd] dark:bg-sky-950 dark:text-sky-200">
            {profile?.population_category?.replace('_', ' ').toUpperCase() || 'PERSONAL CARE'}
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Active Focus:{' '}
            {conditions.length > 0 ? conditions.map((c) => c.name).join(' • ') : 'General Wellness'}
          </span>
          {healthSummary && (
            <span className="rounded-full bg-[#f1f6dc] px-3 py-1 font-bold text-[#5e730d]">
              Health Score: {healthSummary.readiness_score}/100 ({healthSummary.status_label})
            </span>
          )}
        </div>

        <button
          onClick={handleRebuild}
          disabled={rebuilding}
          className="inline-flex items-center gap-2 rounded-full bg-[#0f1115] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#23272f] disabled:opacity-50 dark:bg-[#8ca91e] dark:text-[#0f1115]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rebuilding ? 'animate-spin' : ''}`} />
          {rebuilding ? 'REBUILDING...' : 'REBUILD MY PLAN'}
        </button>
      </div>

      {autoMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{autoMsg}</span>
        </div>
      )}

      <SafetyBanner safetyContext={profile?.safety_context} />

      {/* TOP BENTO ROW: Large Blue Workout Hero + Sky-Blue Hydration Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Blue Hero Workout Card */}
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#48a7f2] to-[#2c88d9] p-6 text-white shadow-[0_14px_34px_rgba(44,136,217,0.24)] lg:col-span-7 sm:p-7">
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-right opacity-85 mix-blend-normal"
            style={{ backgroundImage: `url('/workout-banner.jpg')` }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#2e8ee0] via-[#3d9be8]/75 to-transparent" />

          <div className="relative z-10 flex h-full min-h-[240px] flex-col justify-between">
            <div className="max-w-xs">
              <h2 className="text-2xl leading-tight font-extrabold sm:text-[28px]">
                Your Personalized Workout Starts Here!
              </h2>
              <p className="mt-2 text-xs font-medium text-sky-50">
                Today's safe pick: <strong>{primaryWorkout}</strong> ({progress.planned_minutes} min planned • {progress.completed_minutes} min done)
              </p>
            </div>

            <div className="my-4 flex flex-wrap items-center gap-3">
              <Link
                to="/exercise-planner"
                className="inline-flex items-center gap-2.5 rounded-full bg-white/20 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/30"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/30">
                  <Play className="h-3.5 w-3.5 fill-white text-white" />
                </span>
                <span>Explore Now</span>
              </Link>

              <button
                type="button"
                onClick={handleQuickCompleteWorkout}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#b4d336] px-4 py-2 text-xs font-bold text-[#111315] shadow-sm transition hover:bg-[#c3e246]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Complete Workout
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#8ca91e] text-[10px] font-bold">
                    {conditions.length || 1}C
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#0f1115] text-[10px] font-bold">
                    MET
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-white text-[10px] font-bold text-[#2c88d9]">
                    SAFE
                  </span>
                </div>
                <div className="text-xs">
                  <div className="font-extrabold">12 Categories</div>
                  <div className="text-[11px] text-sky-100">Tailored to your limits</div>
                </div>
              </div>

              <Link
                to="/exercise-planner"
                className="inline-flex items-center gap-3 rounded-full bg-[#0f1115] py-2 pr-2 pl-5 text-xs font-bold text-white shadow-lg transition hover:bg-[#23272f]"
              >
                <span>Daily Workout AI</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f1115]">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Sky-Blue Hydration & Routine Status Card */}
        <div className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#4eaef5] to-[#3492e3] p-6 text-white shadow-[0_14px_34px_rgba(52,146,227,0.24)] lg:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-[175px]">
              <h2 className="text-sm font-bold">Hydration & Routine Status</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-sky-50/90">
                Tap glasses to log daily hydration. Build healthy habits and stay steady.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#b4d336] px-3.5 py-1.5 text-xs font-bold text-[#111315] shadow-xs">
                <span>{hydrationCups >= 8 ? 'Well Done' : 'Keep Sipping'}</span>
                <ThumbsUp className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5" aria-label="Hydration cup tracker">
              {Array.from({ length: 18 }).map((_, idx) => {
                const filled = idx < hydrationCups;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setHydrationCups(idx + 1)}
                    title={`Log ${((idx + 1) * 0.2).toFixed(1)}L`}
                    className="group transition hover:scale-110"
                  >
                    <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
                      <path
                        d="M2 2H18L15.8 22H4.2L2 2Z"
                        fill={filled ? '#1a5a96' : '#ffffff'}
                        fillOpacity={filled ? '0.9' : '0.95'}
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between">
            <div className="flex items-center gap-1.5">
              {(['D', 'W', 'M'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setHydrationRange(period)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                    hydrationRange === period
                      ? 'bg-white text-[#111315] shadow-sm'
                      : 'bg-white/25 text-white hover:bg-white/35'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>

            <div className="text-right">
              <div className="text-4xl font-extrabold tracking-tight">{litersDisplay}L</div>
              <div className="text-xs font-semibold text-sky-100">
                /{hydrationRange === 'D' ? 'Day' : hydrationRange === 'W' ? 'Week' : 'Month'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BENTO ROW: 3 Pure White Rounded Cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Card 1: Adaptive Routine & Deep Sleep Carousel */}
        <div className="undo-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex -space-x-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#8ca91e] text-[10px] font-bold text-white">
                  AI
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#3b9ae8] text-[10px] font-bold text-white">
                  MD
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0f1115] text-[10px] font-bold text-white">
                  RX
                </span>
              </div>
              <Link to="/routine" className="text-xs font-bold text-[#3b9ae8] hover:underline">
                Full Routine
              </Link>
            </div>

            <h3 className="mt-4 text-xl leading-snug font-bold text-[#111315] dark:text-white">
              Experience Adaptive Care & Deep Rest
            </h3>

            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#fafcfe] p-4 dark:border-slate-700 dark:bg-[#19232d]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-xs dark:bg-[#111820] dark:text-slate-200">
                <Moon className="h-3 w-3 text-[#3b9ae8]" />
                {activeSlide.badge}
              </span>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {activeSlide.text}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <div className="text-2xl font-extrabold text-[#111315] dark:text-white">
              {(insightIdx % Math.max(1, carouselSlides.length)) + 1}
              <span className="text-xs font-semibold text-slate-400">/{Math.max(1, carouselSlides.length)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setInsightIdx((i) => (i - 1 + carouselSlides.length) % Math.max(1, carouselSlides.length))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Previous insight"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setInsightIdx((i) => (i + 1) % Math.max(1, carouselSlides.length))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Next insight"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Activity & "CAN I EAT THIS?" Nutrition Segmented Bar Card */}
        <div className="undo-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={handleOpenPantryModal}
                className="group flex items-center gap-2.5 rounded-2xl p-1 -m-1 text-left transition hover:bg-[#f2f6fa] dark:hover:bg-[#1b2530]"
                title="Click to enter commodities you have and get AI diet suggestions"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#111315] group-hover:bg-[#8ca91e] group-hover:text-white dark:bg-slate-800 dark:text-white">
                  <Flame className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#111315] group-hover:text-[#3b9ae8] dark:text-white">
                    <span>Daily Plan & Food Check</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Click to enter ingredients you have
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={handleOpenPantryModal}
                className="shrink-0 rounded-full bg-[#eaf3fc] px-3 py-1 text-[11px] font-bold text-[#2574bd] hover:bg-[#d8ebfc] dark:bg-sky-950 dark:text-sky-200"
              >
                My Commodities
              </button>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-extrabold tracking-tight text-[#111315] dark:text-white">
                  {progress.completed_minutes}
                </span>
                <span className="ml-1 text-xs font-semibold text-slate-500">/ {progress.planned_minutes} min done</span>
              </div>
              <button
                type="button"
                onClick={handleQuickLogMeal}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  quickMealLogged ? 'bg-[#8ca91e] text-white' : 'bg-[#f1f6dc] text-[#5e730d] hover:bg-[#e5efbe]'
                }`}
              >
                {quickMealLogged ? 'Logged ✓' : '+ Log Meal Done'}
              </button>
            </div>

            <div className="mt-3 flex justify-between text-[11px] font-semibold text-slate-400">
              <span>0</span>
              <span>{progress.planned_minutes} min</span>
            </div>

            <div className="mt-1.5 flex h-10 items-end justify-between gap-1">
              {Array.from({ length: totalBars }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full flex-1 rounded-sm transition-all ${
                    i < activeBars ? 'bg-[#a4c22c]' : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>

            <form onSubmit={handleQuickFood} className="mt-4 flex gap-1.5">
              <input
                type="text"
                value={quickFood}
                onChange={(e) => setQuickFood(e.target.value)}
                placeholder="Can I eat Banana / Mango / Idli?"
                className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-[#3b9ae8] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0f161d]"
              />
              <button
                type="submit"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f1115] text-white hover:bg-[#23272f] dark:bg-[#8ca91e] dark:text-[#0f1115]"
                aria-label="Check food"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>

            {quickFoodRes && (
              <div className="mt-2 rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-[#19232d]">
                <span className="font-bold">{quickFoodRes.food_name}: </span>
                <span
                  className={`font-extrabold ${
                    quickFoodRes.rating === 'GREEN'
                      ? 'text-emerald-600'
                      : quickFoodRes.rating === 'YELLOW'
                      ? 'text-amber-600'
                      : 'text-red-600'
                  }`}
                >
                  {quickFoodRes.rating}
                </span>{' '}
                — {quickFoodRes.portion_guidance}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div>
              <div className="font-extrabold text-emerald-700">{healthSummary?.food_counts?.green ?? 0}</div>
              <div className="text-[11px] text-slate-400">Green Foods</div>
            </div>
            <div>
              <div className="font-extrabold text-amber-600">{healthSummary?.food_counts?.yellow ?? 0}</div>
              <div className="text-[11px] text-slate-400">Caution</div>
            </div>
            <div>
              <div className="font-extrabold text-red-600">{healthSummary?.food_counts?.red ?? 0}</div>
              <div className="text-[11px] text-slate-400">Avoided</div>
            </div>
          </div>
        </div>

        {/* Card 3: Auto-Updated Health Part & Weight Curve */}
        <div className="undo-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#111315] dark:bg-slate-800 dark:text-white">
                  <MoveHorizontal className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#111315] dark:text-white">Health Status & Weight</div>
                  <div className="text-[11px] text-slate-400">
                    {profile?.bmi ? `Reference BMI: ${profile.bmi}` : 'Personalized baseline'}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-extrabold text-[#111315] dark:text-white">
                  {profile?.height_cm || 168} <span className="text-xs font-semibold text-slate-500">Cm</span>
                </div>
                <div className="text-[11px] text-slate-400">Height</div>
              </div>
            </div>

            <svg viewBox="0 0 260 72" className="my-3 w-full">
              <defs>
                <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9ed0f6" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#3b9ae8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#9ed0f6" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              <path
                d="M 8 48 C 48 15, 82 15, 118 42 C 154 68, 195 10, 252 44"
                fill="none"
                stroke="#d6eaf9"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 8 38 C 42 66, 76 12, 122 24 C 168 36, 196 66, 252 34"
                fill="none"
                stroke="url(#waveGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle cx="96" cy="20" r="4.5" fill="#3b9ae8" stroke="#ffffff" strokeWidth="2" />
            </svg>

            {/* Upgraded AI Next Recommendations */}
            <div className="space-y-1.5 rounded-2xl bg-[#f6f9fc] p-3 text-[11px] dark:bg-[#1b2530]">
              <div className="flex items-center gap-1 font-bold text-[#3b9ae8]">
                <Sparkles className="h-3.5 w-3.5" /> AI Next-Step Upgrade
              </div>
              <div className="text-slate-700 dark:text-slate-200">
                <strong>Next Workout:</strong> {nextWorkoutBlock ? `${nextWorkoutBlock.name} (${nextWorkoutBlock.duration_min}m)` : primaryWorkout}
              </div>
              <div className="text-slate-700 dark:text-slate-200">
                <strong>Next Food:</strong> {nextDietMeal ? nextDietMeal.suggestion : 'Balanced home meal'}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold tracking-tight text-[#111315] dark:text-white">
                {profile?.weight_kg || 68}
              </span>
              <span className="text-base font-bold text-slate-600 dark:text-slate-300">kg</span>
            </div>
            <div className="text-right text-[11px] leading-snug text-slate-500">
              <div>{progress.completion_pct || 0}% of today's plan completed</div>
              <div className="font-bold text-[#111315] dark:text-white">
                {healthSummary?.status_label || 'Keep it up!'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Connected Quick-Access Modules Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/diagnosis" className="undo-card flex items-center gap-3.5 p-4 hover:border-[#3b9ae8]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#eaf3fc] text-[#3b9ae8]">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold">Diagnosis & Reports</div>
            <div className="truncate text-xs text-slate-500">{conditions.length} condition(s) active</div>
          </div>
        </Link>

        <Link to="/appointments" className="undo-card flex items-center gap-3.5 p-4 hover:border-[#3b9ae8]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6dc] text-[#789215]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold">Doctor Appointments</div>
            <div className="truncate text-xs text-slate-500">
              {appointments[0] ? `${appointments[0].doctor_name} (${appointments[0].appointment_date})` : 'Schedule a visit'}
            </div>
          </div>
        </Link>

        <Link to="/medications" className="undo-card flex items-center gap-3.5 p-4 hover:border-[#3b9ae8]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#eaf3fc] text-[#3b9ae8]">
            <Pill className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold">Medications</div>
            <div className="truncate text-xs text-slate-500">{meds.length} prescribed schedule(s)</div>
          </div>
        </Link>

        <Link to="/assistant" className="undo-card flex items-center gap-3.5 p-4 hover:border-[#3b9ae8]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0f1115] text-[#c7e945]">
            <Bot className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold">UNDO AI Assistant</div>
            <div className="truncate text-xs text-slate-500">Adapt plan or check foods</div>
          </div>
        </Link>
      </div>

      {/* Interactive Commodities & Diet Food Modal triggered from "Daily Plan & Food Check" */}
      {pantryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs" onClick={() => setPantryModalOpen(false)}>
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-7 dark:bg-[#141c24]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f1f6dc] text-[#6e8513]">
                  <UtensilsCrossed className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#111315] dark:text-white">
                    Daily Plan & Food Check — What Commodities Do You Have?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select or enter the ingredients you have today, and UNDO AI will suggest healthy meals made with them.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPantryModalOpen(false)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSuggestPantryDiet} className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {commonCommodities.map((item) => {
                  const active = selectedCommodities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setSelectedCommodities((prev) =>
                          prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                        )
                      }
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-[#8ca91e] text-white'
                          : 'bg-[#f6f9fc] text-slate-700 hover:bg-slate-100 dark:bg-[#1b2530] dark:text-slate-200'
                      }`}
                    >
                      • {item}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={customCommodities}
                  onChange={(e) => setCustomCommodities(e.target.value)}
                  placeholder="Enter other commodities you have (e.g., Ragi, Oats, Tomatoes, Sprouts)"
                  className="undo-input flex-1"
                />
                <button type="submit" disabled={pantryLoading} className="undo-btn-primary shrink-0">
                  <Sparkles className="h-4 w-4" />
                  {pantryLoading ? 'Suggesting...' : 'Suggest Diet Food'}
                </button>
              </div>
            </form>

            {modalErr && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-200">
                {modalErr}
              </div>
            )}

            {modalMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{modalMsg}</span>
              </div>
            )}

            {pantryResult && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-[#eaf3fc] p-3 text-xs font-semibold text-[#1d5e99] dark:bg-sky-950/40 dark:text-sky-200">
                  {pantryResult.workout_sync_note}
                </div>

                {pantryResult.avoid_items?.length > 0 && (
                  <div className="rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-900 dark:bg-red-950/40 dark:text-red-200">
                    Allergy / Medical Safety Notice: Excluded {pantryResult.avoid_items.join(', ')} based on your profile.
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  {pantryResult.meals.map((m: any) => {
                    const isLogged = Boolean(loggedSlots[m.slot]);
                    const isLogging = loggingSlot === m.slot;
                    const imgSrc = getMealImage(m);
                    return (
                      <div key={m.slot} className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-[#f8fbfe] shadow-xs dark:border-slate-700 dark:bg-[#1b2530]">
                        <div className="h-36 w-full overflow-hidden bg-[#eef5fc]">
                          <img
                            key={imgSrc}
                            src={imgSrc}
                            alt={m.suggestion}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#3b9ae8] uppercase">{m.slot}</span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-[#141c24]">
                              {m.time}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-[#111315] dark:text-white">{m.suggestion}</p>
                          <button
                            type="button"
                            disabled={isLogging}
                            onClick={async () => {
                              setLoggingSlot(m.slot);
                              setModalErr('');
                              try {
                                const res = await api.logHealthActivity({
                                  activity_type: 'meal',
                                  title: `${m.slot}: ${m.suggestion}`,
                                  food_rating: 'GREEN',
                                  notes: 'Logged from Daily Plan & Food Check',
                                });
                                setHealthSummary(res.health_summary);
                                setLoggedSlots((prev) => ({ ...prev, [m.slot]: true }));
                                const text = `Logged ${m.slot}! Health Score updated to ${res.health_summary.readiness_score}/100.`;
                                setModalMsg(text);
                                setAutoMsg(text);
                              } catch (err: any) {
                                setModalErr(err?.message || 'Could not log meal. Please try again.');
                              } finally {
                                setLoggingSlot(null);
                              }
                            }}
                            className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition ${
                              isLogged
                                ? 'bg-[#0f1115] text-white dark:bg-[#3b9ae8]'
                                : 'bg-[#8ca91e] text-white hover:bg-[#7b9617]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {isLogging ? 'Saving...' : isLogged ? 'Logged ✓ Health Updated' : 'Log Meal Eaten & Update Health'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
