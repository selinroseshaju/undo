import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Save, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const DietPlannerPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [dietPlan, setDietPlan] = useState<any | null>(null);
  const [commoditiesList, setCommoditiesList] = useState<string[]>([]);
  const [pantryItems, setPantryItems] = useState<string[]>(['Idli / Dosa Batter', 'Dal / Lentils', 'Vegetables / Sabzi', 'Curd / Yogurt']);
  const [pantryDiet, setPantryDiet] = useState<any | null>(null);
  const [form, setForm] = useState<any>({});
  const [savedMsg, setSavedMsg] = useState('');

  const loadDiet = () => {
    api.getDietPlan().then(setDietPlan).catch(() => {});
  };

  useEffect(() => {
    loadDiet();
    api.getCommonCommodities().then((r) => setCommoditiesList(r.commodities || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      setForm({
        wake_time: profile.wake_time || '07:00',
        breakfast_time: profile.breakfast_time || '07:30',
        lunch_time: profile.lunch_time || '13:00',
        dinner_time: profile.dinner_time || '19:30',
        dietary_type: profile.dietary_type || 'vegetarian',
        food_budget: profile.food_budget || 'moderate',
        cooking_preference: profile.cooking_preference || 'home_cooked',
        liked_text: (profile.liked_foods || []).join(', '),
        disliked_text: (profile.disliked_foods || []).join(', '),
        allergies_text: (profile.allergies || []).join(', '),
      });
      if (profile.liked_foods?.length) setPantryItems(profile.liked_foods);
    }
  }, [profile]);

  const handleSaveDietPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    await api.updateProfile({
      wake_time: form.wake_time,
      breakfast_time: form.breakfast_time,
      lunch_time: form.lunch_time,
      dinner_time: form.dinner_time,
      dietary_type: form.dietary_type,
      food_budget: form.food_budget,
      cooking_preference: form.cooking_preference,
      liked_foods: (form.liked_text || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      disliked_foods: (form.disliked_text || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      allergies: (form.allergies_text || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      change_reason: 'Updated Diet Planner preferences',
    });
    await refreshProfile();
    loadDiet();
    setSavedMsg('Meal timings and cultural food preferences saved — plan updated!');
  };

  const generateFromPantry = async () => {
    const res = await api.buildPantryDiet({ commodities: pantryItems });
    setPantryDiet(res);
  };

  const activeMeals = pantryDiet?.meals || dietPlan?.meals || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#111315] dark:text-white">
          <CalendarDays className="h-6 w-6 text-[#8ca91e]" />
          Personalized Healthy Diet Planner
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Pick the ingredients you have or update your daily meal times — UNDO AI suggests healthy meals around your medical needs.
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {savedMsg}
        </div>
      )}

      {/* Quick Commodities Selector */}
      <div className="undo-card space-y-3 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#111315] dark:text-white">
            Available Ingredients in Your Kitchen
          </h2>
          <button type="button" onClick={generateFromPantry} className="undo-btn-primary py-2 text-xs">
            <Sparkles className="h-3.5 w-3.5" /> Suggest Diet Plan From My Ingredients
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {commoditiesList.map((item) => {
            const selected = pantryItems.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() =>
                  setPantryItems((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
                }
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  selected
                    ? 'bg-[#8ca91e] text-white'
                    : 'bg-[#f6f9fc] text-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                }`}
              >
                • {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleSaveDietPrefs} className="undo-card space-y-4 p-6 lg:col-span-2">
          <h2 className="text-base font-bold">Your Meal Timings & Preferences</h2>

          <div className="grid grid-cols-2 gap-3">
            {[
              ['wake_time', 'Wake up'],
              ['breakfast_time', 'Breakfast'],
              ['lunch_time', 'Lunch'],
              ['dinner_time', 'Dinner'],
            ].map(([k, lbl]) => (
              <div key={k}>
                <label className="mb-1 block text-xs font-semibold">{lbl}</label>
                <input
                  type="time"
                  value={form[k] || ''}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className="undo-input py-2 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Diet</label>
              <select
                value={form.dietary_type || 'vegetarian'}
                onChange={(e) => setForm({ ...form, dietary_type: e.target.value })}
                className="undo-input px-2 py-2 text-xs"
              >
                <option value="vegetarian">Veg</option>
                <option value="eggetarian">Egg+Veg</option>
                <option value="non_vegetarian">Non-Veg</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Budget</label>
              <select
                value={form.food_budget || 'moderate'}
                onChange={(e) => setForm({ ...form, food_budget: e.target.value })}
                className="undo-input px-2 py-2 text-xs"
              >
                <option value="budget">Budget</option>
                <option value="moderate">Moderate</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Cooking</label>
              <select
                value={form.cooking_preference || 'home_cooked'}
                onChange={(e) => setForm({ ...form, cooking_preference: e.target.value })}
                className="undo-input px-2 py-2 text-xs"
              >
                <option value="home_cooked">Home</option>
                <option value="mixed">Mixed</option>
                <option value="eating_out">Outside</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Foods You Enjoy / Have</label>
            <input
              type="text"
              value={form.liked_text || ''}
              onChange={(e) => setForm({ ...form, liked_text: e.target.value })}
              placeholder="Idli, Dosa, Puttu, Chapati, Dal, Fish"
              className="undo-input py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Foods You Dislike</label>
            <input
              type="text"
              value={form.disliked_text || ''}
              onChange={(e) => setForm({ ...form, disliked_text: e.target.value })}
              className="undo-input py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Allergies</label>
            <input
              type="text"
              value={form.allergies_text || ''}
              onChange={(e) => setForm({ ...form, allergies_text: e.target.value })}
              placeholder="e.g., peanut, milk"
              className="undo-input py-2 text-xs"
            />
          </div>

          <button type="submit" className="undo-btn-primary w-full py-2.5 text-xs">
            <Save className="h-4 w-4" /> Update Flexible Meal Plan
          </button>
        </form>

        <div className="undo-card space-y-4 p-6 lg:col-span-3">
          <h2 className="text-lg font-bold text-[#111315] dark:text-white">
            {pantryDiet ? 'AI Diet Plan Using Your Kitchen Ingredients' : 'Your Flexible Daily Meal Schedule'}
          </h2>

          {pantryDiet?.workout_sync_note && (
            <div className="rounded-xl bg-[#eaf3fc] p-3 text-xs font-medium text-[#1d5e99] dark:bg-sky-950/40 dark:text-sky-200">
              {pantryDiet.workout_sync_note}
            </div>
          )}

          <div className="space-y-3">
            {activeMeals.map((m: any) => (
              <div key={m.slot} className="rounded-2xl bg-[#f6f9fc] p-4 dark:bg-[#1b2530]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#3b9ae8]">{m.slot}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-[#141c24] dark:text-slate-200">
                    {m.time}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#111315] dark:text-white">{m.suggestion}</p>
                {m.alternatives?.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Swap options: {m.alternatives.join(' • ')}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#f1f6dc]/70 p-4 dark:bg-lime-950/30">
            <div className="mb-2 text-xs font-bold uppercase text-[#5e730d] dark:text-lime-200">
              Medical & Nutritional Considerations
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {(dietPlan?.medical_nutrition_notes || []).map((n: string, i: number) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8ca91e]" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
