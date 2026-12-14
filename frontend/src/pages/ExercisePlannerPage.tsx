import React, { useEffect, useState } from 'react';
import { Dumbbell, ShieldAlert, CheckCircle2, Sparkles, Info, ArrowRight, Clock } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SafetyBanner } from '../components/SafetyBanner';

export const ExercisePlannerPage: React.FC = () => {
  const { profile } = useAuth();
  const [catalogData, setCatalogData] = useState<any | null>(null);

  // Two primary daily workout options: 1) Time available, 2) Exercises user can do
  const [dailyMinutes, setDailyMinutes] = useState<number>(20);
  const [doableIds, setDoableIds] = useState<string[]>(['walking', 'stretching', 'chair_exercises', 'breathing_exercises']);
  const [dailySuggestion, setDailySuggestion] = useState<any | null>(null);
  const [suggestingDaily, setSuggestingDaily] = useState(false);
  const [workoutDoneMsg, setWorkoutDoneMsg] = useState('');

  // MY BODY, MY WORKOUT states
  const [selectedExId, setSelectedExId] = useState('jumping_jacks');
  const [targetCalories, setTargetCalories] = useState<number>(100);
  const [customTarget, setCustomTarget] = useState<string>('100');
  const [availMins, setAvailMins] = useState<number>(20);
  const [workoutResult, setWorkoutResult] = useState<any | null>(null);
  const [building, setBuilding] = useState(false);
  const [activePopTab, setActivePopTab] = useState<string>('');

  useEffect(() => {
    api.getExerciseCatalog().then((res) => {
      setCatalogData(res);
      setActivePopTab(profile?.population_category || res.population_categories?.[0]?.id || 'elderly');
      setAvailMins(profile?.available_exercise_minutes || 20);
      setDailyMinutes(profile?.available_exercise_minutes || 20);
      const eligible = (res.exercises || []).filter((e: any) => e.eligibility !== 'restricted').map((e: any) => e.id);
      if (eligible.length > 0) setDoableIds(eligible.slice(0, 5));
    });
  }, [profile]);

  const toggleDoable = (id: string) => {
    setDoableIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSuggestDaily = async () => {
    setSuggestingDaily(true);
    setWorkoutDoneMsg('');
    try {
      const res = await api.suggestDailyWorkout({
        available_minutes: dailyMinutes,
        selected_exercise_ids: doableIds,
      });
      setDailySuggestion(res);
    } finally {
      setSuggestingDaily(false);
    }
  };

  const handleCompleteSuggestedWorkout = async () => {
    if (!dailySuggestion) return;
    const summaryTitle = dailySuggestion.blocks.map((b: any) => b.name).join(' + ');
    const res = await api.logHealthActivity({
      activity_type: 'workout',
      title: summaryTitle,
      minutes: dailySuggestion.total_minutes,
      calories_est: Math.round((dailySuggestion.estimated_calories_min + dailySuggestion.estimated_calories_max) / 2),
      notes: 'Completed AI-suggested daily workout',
    });
    setWorkoutDoneMsg(
      `Workout logged (${dailySuggestion.total_minutes} min)! Your Health Status updated to "${res.health_summary.status_label}" (Score: ${res.health_summary.readiness_score}/100) and AI refreshed your next workout & food plan.`
    );
  };

  const handleBuild = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setBuilding(true);
    try {
      const targetVal = Number(customTarget) || targetCalories;
      const res = await api.buildWorkout({
        exercise_id: selectedExId,
        target_calories: targetVal,
        available_minutes: availMins,
      });
      setWorkoutResult(res);
    } finally {
      setBuilding(false);
    }
  };

  const exercises = catalogData?.exercises || [];
  const popCategories = catalogData?.population_categories || [];
  const currentPop = popCategories.find((p: any) => p.id === activePopTab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#111315] dark:text-white">
          <Dumbbell className="h-6 w-6 text-[#3b9ae8]" />
          Daily Workout & AI Exercise Planner
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Choose how much time you have and what exercises you can do — UNDO AI builds your safe daily plan and updates your health score.
        </p>
      </div>

      <SafetyBanner safetyContext={catalogData?.safety_context} />

      {/* TWO PRIMARY OPTIONS: 1) Time you exercise  2) Exercises you can do -> AI Suggestion */}
      <div className="undo-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf3fc] px-3 py-1 text-xs font-bold text-[#2574bd]">
              <Sparkles className="h-3.5 w-3.5" /> Daily AI Workout Builder
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#111315] dark:text-white">
              Two Quick Questions for Today's Workout
            </h2>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Option 1: How much time */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#f6f9fc] p-5 dark:border-slate-700 dark:bg-[#1b2530]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111315] dark:text-white">
              <Clock className="h-4 w-4 text-[#3b9ae8]" />
              Option 1: How much time can you exercise today?
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[10, 15, 20, 30, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDailyMinutes(m)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    dailyMinutes === m
                      ? 'bg-[#0f1115] text-white dark:bg-[#8ca91e] dark:text-[#0f1115]'
                      : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-[#141c24] dark:text-slate-200'
                  }`}
                >
                  • {m} min
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={90}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value) || 15)}
                className="undo-input w-24 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Option 2: What exercises can you do */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#f6f9fc] p-5 dark:border-slate-700 dark:bg-[#1b2530]">
            <div className="text-sm font-bold text-[#111315] dark:text-white">
              Option 2: What all exercises can you do?
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Tap any movement you feel comfortable doing today.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {exercises.map((ex: any) => {
                const selected = doableIds.includes(ex.id);
                const isRestricted = ex.eligibility === 'restricted';
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleDoable(ex.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      selected
                        ? isRestricted
                          ? 'bg-amber-600 text-white'
                          : 'bg-[#8ca91e] text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-[#141c24] dark:text-slate-200'
                    }`}
                  >
                    • {ex.category} {isRestricted ? '(Safety Flag)' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button type="button" onClick={handleSuggestDaily} disabled={suggestingDaily} className="undo-btn-primary">
          <Sparkles className="h-4 w-4" />
          {suggestingDaily ? 'Generating AI Workout...' : 'Suggest Safe Exercises Using AI'}
          <ArrowRight className="h-4 w-4" />
        </button>

        {workoutDoneMsg && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100">
            {workoutDoneMsg}
          </div>
        )}

        {dailySuggestion && (
          <div className="space-y-4 rounded-2xl border border-sky-200 bg-[#eaf3fc]/60 p-5 dark:border-sky-800/40 dark:bg-sky-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#111315] dark:text-white">
                  AI Suggested Daily Routine ({dailySuggestion.total_minutes} min • ~{dailySuggestion.estimated_calories_min}–{dailySuggestion.estimated_calories_max} kcal)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{dailySuggestion.upgrade_note}</p>
              </div>
              <button
                type="button"
                onClick={handleCompleteSuggestedWorkout}
                className="inline-flex items-center gap-2 rounded-full bg-[#8ca91e] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#7b9617]"
              >
                <CheckCircle2 className="h-4 w-4" /> Mark Workout Done & Update Health
              </button>
            </div>

            {dailySuggestion.filtered_out?.length > 0 && (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                <strong>Safety Filter Removed:</strong>{' '}
                {dailySuggestion.filtered_out.map((f: any) => `${f.name} (${f.reasons[0]})`).join(' • ')}
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-3">
              {dailySuggestion.blocks.map((b: any) => (
                <div key={b.exercise_id} className="rounded-2xl bg-white p-4 shadow-xs dark:bg-[#141c24]">
                  <span className="text-[11px] font-bold text-[#3b9ae8] uppercase">{b.phase}</span>
                  <div className="mt-1 text-sm font-bold text-[#111315] dark:text-white">{b.name}</div>
                  <div className="mt-1 text-xs font-semibold text-[#8ca91e]">
                    {b.duration_min} min • {b.estimated_reps}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{b.description}</p>
                  <div className="mt-2 text-[11px] text-slate-400">{b.rest_period}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MY BODY, MY WORKOUT */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleBuild} className="undo-card space-y-5 p-6">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f6dc] px-3 py-1 text-xs font-bold text-[#6e8513]">
              <Sparkles className="h-3.5 w-3.5" /> MY BODY, MY WORKOUT
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#111315] dark:text-white">Calorie-Target Safe Builder</h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Try requesting 100 calories with Jumping Jacks — if your profile has knee pain, pregnancy, or bed rest, UNDO safely swaps to an appropriate alternative.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Choose Exercise Type</label>
            <select value={selectedExId} onChange={(e) => setSelectedExId(e.target.value)} className="undo-input">
              {exercises.map((ex: any) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} (MET {ex.met} — {ex.eligibility.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Approximate Calorie Target</label>
            <div className="flex flex-wrap gap-2">
              {[50, 100, 150].map((kcal) => (
                <button
                  key={kcal}
                  type="button"
                  onClick={() => {
                    setTargetCalories(kcal);
                    setCustomTarget(String(kcal));
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    Number(customTarget) === kcal
                      ? 'bg-[#0f1115] text-white dark:bg-[#8ca91e] dark:text-[#0f1115]'
                      : 'bg-[#f6f9fc] text-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                  }`}
                >
                  {kcal} kcal
                </button>
              ))}
              <input
                type="number"
                min={10}
                max={600}
                value={customTarget}
                onChange={(e) => setCustomTarget(e.target.value)}
                placeholder="Custom"
                className="undo-input w-28 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Available Time Today (minutes)</label>
            <input
              type="number"
              min={5}
              max={90}
              value={availMins}
              onChange={(e) => setAvailMins(Number(e.target.value))}
              className="undo-input"
            />
          </div>

          <button type="submit" disabled={building} className="undo-btn-primary w-full">
            {building ? 'Checking Safety & Calculating...' : 'Generate Personalized Workout'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Result card */}
        <div className="undo-card p-6">
          <h3 className="text-lg font-bold text-[#111315] dark:text-white">YOUR PERSONALIZED WORKOUT</h3>

          {!workoutResult ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Select an exercise and target on the left to compute a transparent MET-based workout estimate tailored to your profile.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {workoutResult.alternative_used && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-100">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldAlert className="h-4 w-4" /> Safe Alternative Selected
                  </div>
                  <p className="mt-1 leading-relaxed">{workoutResult.alternative_reason}</p>
                </div>
              )}

              {workoutResult.target_warning && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-950 dark:border-blue-800/40 dark:bg-blue-950/30 dark:text-blue-100">
                  <strong>Target Safety Note:</strong> {workoutResult.target_warning}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-[#f6f9fc] p-3 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Selected Exercise</div>
                  <div className="mt-0.5 text-sm font-bold text-[#111315] dark:text-white">
                    {workoutResult.selected_exercise_name}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-3 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Estimated Duration</div>
                  <div className="mt-0.5 text-sm font-bold text-[#111315] dark:text-white">
                    {workoutResult.estimated_duration_min} minutes
                  </div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-3 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Estimated Calories (Range)</div>
                  <div className="mt-0.5 text-sm font-bold text-[#8ca91e]">
                    ~{workoutResult.estimated_calories_min} – {workoutResult.estimated_calories_max} kcal
                  </div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-3 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Estimated Repetitions</div>
                  <div className="mt-0.5 font-semibold text-[#111315] dark:text-white">{workoutResult.estimated_reps}</div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div><strong>Rest Period:</strong> {workoutResult.rest_period}</div>
                <div><strong>Weekly Frequency:</strong> {workoutResult.weekly_frequency}</div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-3 text-xs dark:border-slate-700">
                <div className="mb-1 flex items-center gap-1 font-bold text-[#3b9ae8]">
                  <Info className="h-3.5 w-3.5" /> Transparent MET Calculation Assumptions
                </div>
                <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  {(workoutResult.assumptions || []).map((a: string, i: number) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Different Exercises for Different People (10 Categories) */}
      <div className="undo-card p-6">
        <h2 className="text-lg font-bold text-[#111315] dark:text-white">
          Different Exercises for Different People (10 Specialized Categories)
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {popCategories.map((cat: any) => (
            <button
              key={cat.id}
              onClick={() => setActivePopTab(cat.id)}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                activePopTab === cat.id
                  ? 'bg-[#0f1115] text-white dark:bg-[#8ca91e] dark:text-[#0f1115]'
                  : 'bg-[#f6f9fc] text-slate-700 hover:bg-slate-100 dark:bg-[#1b2530] dark:text-slate-200'
              }`}
            >
              {cat.label}
              {profile?.population_category === cat.id ? ' (You)' : ''}
            </button>
          ))}
        </div>

        {currentPop && (
          <div className="mt-4 rounded-2xl bg-[#f6f9fc] p-4 dark:bg-[#1b2530]">
            <div className="flex items-center gap-2 font-bold text-[#111315] dark:text-white">
              <CheckCircle2 className="h-4 w-4 text-[#8ca91e]" />
              {currentPop.label}
            </div>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
              <strong>Focus:</strong> {currentPop.focus}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              <strong>Eligibility Rules:</strong> {currentPop.eligibility_notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
