import React, { useEffect, useState } from 'react';
import { UtensilsCrossed, Search, Upload, CheckCircle2, AlertTriangle, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../api/client';

const QUICK_EXAMPLES = ['Banana', 'Mango', 'Idli', 'Dosa', 'Puttu', 'Rice', 'Chapati', 'Dal', 'Eggs', 'Fish', 'Vegetables', 'Packaged Chips'];

const MEAL_IMAGES: Record<string, string> = {
  Breakfast: '/foods/breakfast.jpg',
  'Mid-Day Snack': '/foods/snack.jpg',
  Lunch: '/foods/lunch.jpg',
  Dinner: '/foods/dinner.jpg',
};

export const FoodAnalyzerPage: React.FC = () => {
  const [query, setQuery] = useState('Banana');
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageLabel, setImageLabel] = useState('');
  const [loading, setLoading] = useState(false);

  // Pantry / Commodities AI Diet Plan
  const [commoditiesList, setCommoditiesList] = useState<string[]>([]);
  const [selectedCommodities, setSelectedCommodities] = useState<string[]>(['Rice', 'Dal / Lentils', 'Vegetables / Sabzi', 'Curd / Yogurt']);
  const [extraCommodities, setExtraCommodities] = useState('');
  const [pantryPlan, setPantryPlan] = useState<any | null>(null);
  const [mealLoggedMsg, setMealLoggedMsg] = useState('');

  const loadHistory = () => {
    api.getFoodHistory().then((r) => setHistory(r.logs || [])).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
    api.getCommonCommodities().then((r) => setCommoditiesList(r.commodities || [])).catch(() => {});
  }, []);

  const toggleCommodity = (item: string) => {
    setSelectedCommodities((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleBuildPantryDiet = async () => {
    setMealLoggedMsg('');
    const extras = extraCommodities.split(',').map((s) => s.trim()).filter(Boolean);
    const res = await api.buildPantryDiet({
      commodities: [...selectedCommodities, ...extras],
    });
    setPantryPlan(res);
  };

  const handleLogMealDone = async (slot: string, suggestion: string) => {
    const res = await api.logHealthActivity({
      activity_type: 'meal',
      title: `${slot}: ${suggestion}`,
      food_rating: 'GREEN',
      notes: 'Logged from Pantry AI Diet Plan',
    });
    setMealLoggedMsg(
      `Meal logged! Your Health Status automatically updated to "${res.health_summary.status_label}" (Score: ${res.health_summary.readiness_score}/100) and refreshed your recommendations.`
    );
    loadHistory();
  };

  const analyzeText = async (foodName: string) => {
    if (!foodName.trim()) return;
    setLoading(true);
    try {
      const res = await api.analyzeFood({ food_name: foodName });
      setAnalysis(res);
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  const analyzeImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', imageFile);
      fd.append('ocr_or_label', imageLabel);
      const res = await api.analyzeFoodImage(fd);
      setAnalysis(res);
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  const badgeStyle = (rating: string) => {
    if (rating === 'GREEN') return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-100';
    if (rating === 'YELLOW') return 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-900/50 dark:text-amber-100';
    return 'bg-red-100 text-red-950 border-red-300 dark:bg-red-900/50 dark:text-red-100';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#111315] dark:text-white">
          <UtensilsCrossed className="h-6 w-6 text-[#8ca91e]" />
          Food Analyzer & AI Kitchen Diet Planner
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Tell UNDO AI what food ingredients you have at home for an instant healthy diet plan, or check any individual food item.
        </p>
      </div>

      {/* Tell UNDO AI what commodities you have -> AI healthy diet plan */}
      <div className="undo-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f6dc] px-3 py-1 text-xs font-bold text-[#6e8513]">
              <Sparkles className="h-3.5 w-3.5" /> What Do You Have Today?
            </span>
            <h2 className="mt-2 text-lg font-bold text-[#111315] dark:text-white">
              Tell AI Your Available Ingredients & Get a Healthy Diet Plan
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {commoditiesList.map((item) => {
            const active = selectedCommodities.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleCommodity(item)}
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

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={extraCommodities}
            onChange={(e) => setExtraCommodities(e.target.value)}
            placeholder="Add extra commodities you have (comma-separated, e.g., Ragi, Sprouts, Cucumber)"
            className="undo-input flex-1"
          />
          <button type="button" onClick={handleBuildPantryDiet} className="undo-btn-primary shrink-0">
            <Sparkles className="h-4 w-4" /> Suggest Diet Plan From What I Have
          </button>
        </div>

        {mealLoggedMsg && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100">
            {mealLoggedMsg}
          </div>
        )}

        {pantryPlan && (
          <div className="space-y-4 rounded-2xl border border-sky-200 bg-[#eaf3fc]/50 p-5 dark:border-sky-800/40 dark:bg-sky-950/20">
            <div className="text-xs font-semibold text-[#1d5e99] dark:text-sky-200">
              {pantryPlan.workout_sync_note}
            </div>

            {pantryPlan.avoid_items?.length > 0 && (
              <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-900 dark:bg-red-950/40 dark:text-red-200">
                Allergy / Condition Alert: Avoided {pantryPlan.avoid_items.join(', ')} based on your health profile.
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {pantryPlan.meals.map((m: any) => (
                <div key={m.slot} className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-xs dark:bg-[#141c24]">
                  <div className="h-32 w-full overflow-hidden bg-[#eef5fc]">
                    <img
                      key={m.image || m.slot}
                      src={m.image || MEAL_IMAGES[m.slot] || '/foods/lunch.jpg'}
                      alt={m.suggestion}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#3b9ae8] uppercase">{m.slot}</span>
                        <span className="text-xs font-semibold text-slate-400">{m.time}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-[#111315] dark:text-white">{m.suggestion}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLogMealDone(m.slot, m.suggestion)}
                      className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f1f6dc] px-3 py-1.5 text-xs font-bold text-[#5e730d] hover:bg-[#e4eebc]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Log Meal Eaten & Update Health
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CAN I EAT THIS? Individual Food & Photo Analyzer */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="undo-card space-y-5 p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              analyzeText(query);
            }}
            className="space-y-3"
          >
            <label className="block text-xs font-bold uppercase text-[#3b9ae8]">
              "CAN I EAT THIS?" — Check Any Food Item
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., Banana, Mango, Idli, Puttu, Rice..."
                className="undo-input"
              />
              <button type="submit" disabled={loading} className="undo-btn-primary shrink-0">
                <Search className="h-4 w-4" /> Analyze
              </button>
            </div>
          </form>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-500">Quick Examples (Indian & Everyday Foods):</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_EXAMPLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery(item);
                    analyzeText(item);
                  }}
                  className="rounded-full bg-[#f6f9fc] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:bg-[#1b2530] dark:text-slate-200"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={analyzeImage} className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              <Upload className="h-4 w-4" /> Or Upload a Food / Packaged Label Image
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="undo-input text-xs"
            />
            <input
              type="text"
              value={imageLabel}
              onChange={(e) => setImageLabel(e.target.value)}
              placeholder="Optional food name / note (e.g., Masala Dosa or Banana)"
              className="undo-input text-xs"
            />
            <button type="submit" disabled={!imageFile || loading} className="undo-btn-secondary w-full py-2.5 text-xs">
              Analyze Uploaded Food Photo
            </button>
          </form>
        </div>

        <div className="undo-card p-6">
          {!analysis ? (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Enter or tap any food item on the left to see your personalized GREEN / YELLOW / RED clinical food report.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-500">{analysis.category}</span>
                  <h2 className="text-xl font-bold text-[#111315] dark:text-white">{analysis.food_name}</h2>
                </div>
                <div className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${badgeStyle(analysis.rating)}`}>
                  {analysis.rating === 'GREEN' && <CheckCircle2 className="h-4 w-4" />}
                  {analysis.rating === 'YELLOW' && <AlertTriangle className="h-4 w-4" />}
                  {analysis.rating === 'RED' && <ShieldAlert className="h-4 w-4" />}
                  {analysis.rating}
                </div>
              </div>

              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{analysis.suitability_summary}</p>

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-2xl bg-[#f6f9fc] p-2.5 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Calories</div>
                  <div className="font-bold">{analysis.nutrition.calories} kcal</div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-2.5 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Carbs</div>
                  <div className="font-bold">{analysis.nutrition.carbs_g} g</div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-2.5 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Protein</div>
                  <div className="font-bold">{analysis.nutrition.protein_g} g</div>
                </div>
                <div className="rounded-2xl bg-[#f6f9fc] p-2.5 dark:bg-[#1b2530]">
                  <div className="text-slate-500">Fiber</div>
                  <div className="font-bold">{analysis.nutrition.fiber_g} g</div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#f1f6dc]/70 p-3 text-xs dark:bg-lime-950/30">
                <strong>Portion Guidance:</strong> {analysis.portion_guidance}
              </div>

              <div className="space-y-1 text-xs">
                <strong>Personal Precautions:</strong>
                <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  {(analysis.precautions || []).map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="undo-card p-6">
          <h3 className="text-sm font-bold uppercase text-slate-600 dark:text-slate-300">Recent Food Checks & Logs</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="flex items-center justify-between rounded-2xl border border-slate-200/80 p-3 text-xs dark:border-slate-700">
                <span className="truncate pr-2 font-semibold">{h.food_name}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(h.rating)}`}>{h.rating}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
