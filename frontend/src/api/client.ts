const TOKEN_KEY = 'undo_access_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.detail) detail = typeof errJson.detail === 'string' ? errJson.detail : JSON.stringify(errJson.detail);
    } catch {
      // ignore non-json
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  health: () => request<{ status: string; database_backend: string; has_env_gemini: boolean; has_env_openai: boolean }>('/api/health'),

  // Auth
  register: (payload: { full_name: string; password: string; email?: string }) =>
    request<{ access_token: string; user: any; onboarding_completed: boolean }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { identifier?: string; email?: string; password: string }) =>
    request<{ access_token: string; user: any; onboarding_completed: boolean }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  demoLogin: (demo_key: string) =>
    request<{ access_token: string; user: any; onboarding_completed: boolean }>('/api/auth/demo-login', { method: 'POST', body: JSON.stringify({ demo_key }) }),
  me: () => request<any>('/api/auth/me'),
  deleteAccount: () => request<{ deleted: boolean; message: string }>('/api/auth/account', { method: 'DELETE' }),

  // Demo
  getDemoProfiles: () => request<{ profiles: any[]; sample_sheets: any[]; walkthrough_steps: any[] }>('/api/demo/profiles'),

  // Profile & Closed-Loop Health Summary
  getProfile: () => request<any>('/api/profile'),
  updateProfile: (payload: Record<string, any>) =>
    request<{ profile: any; reassessed: boolean }>('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getHealthSummary: () => request<any>('/api/profile/health-summary'),
  logHealthActivity: (payload: { activity_type: 'workout' | 'meal'; title: string; minutes?: number; calories_est?: number; food_rating?: string; notes?: string }) =>
    request<{ logged: boolean; health_summary: any }>('/api/profile/log-activity', { method: 'POST', body: JSON.stringify(payload) }),

  // Diagnosis
  searchConditions: (q: string) => request<{ results: any[] }>(`/api/diagnosis/search?q=${encodeURIComponent(q)}`),
  getConditions: () => request<{ conditions: any[]; documents: any[] }>('/api/diagnosis/conditions'),
  uploadDiagnosis: (formData: FormData) =>
    request<any>('/api/diagnosis/upload', { method: 'POST', body: formData }),
  confirmDocument: (payload: any) =>
    request<any>('/api/diagnosis/confirm-document', { method: 'POST', body: JSON.stringify(payload) }),
  addManualCondition: (payload: any) =>
    request<any>('/api/diagnosis/manual', { method: 'POST', body: JSON.stringify(payload) }),

  // Exercises
  getExerciseCatalog: () => request<{ safety_context: any; population_categories: any[]; exercises: any[] }>('/api/exercises/catalog'),
  setExercisePreference: (payload: { exercise_id: string; category: string; preference: string; notes?: string }) =>
    request<any>('/api/exercises/preference', { method: 'PUT', body: JSON.stringify(payload) }),
  buildWorkout: (payload: { exercise_id: string; target_calories?: number; available_minutes?: number }) =>
    request<any>('/api/exercises/build-workout', { method: 'POST', body: JSON.stringify(payload) }),
  suggestDailyWorkout: (payload: { available_minutes: number; selected_exercise_ids: string[] }) =>
    request<any>('/api/exercises/suggest-daily', { method: 'POST', body: JSON.stringify(payload) }),
  getSavedWorkouts: () => request<{ plans: any[] }>('/api/exercises/plans'),

  // Food & Diet
  getFoodCatalog: () => request<{ items: any[] }>('/api/food/catalog'),
  getCommonCommodities: () => request<{ commodities: string[] }>('/api/food/commodities'),
  buildPantryDiet: (payload: { commodities: string[]; meal_focus?: string }) =>
    request<any>('/api/food/pantry-diet-plan', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeFood: (payload: { food_name: string; image_hint?: string }) =>
    request<any>('/api/food/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeFoodImage: (formData: FormData) =>
    request<any>('/api/food/analyze-image', { method: 'POST', body: formData }),
  getFoodHistory: () => request<{ logs: any[] }>('/api/food/history'),
  getDietPlan: () => request<any>('/api/food/diet-plan'),

  // Routine
  getTodayRoutine: () => request<any>('/api/routine/today'),
  rebuildRoutine: () => request<any>('/api/routine/rebuild', { method: 'POST' }),
  actOnRoutineItem: (itemId: number, payload: { action: string; time_slot?: string; skip_reason?: string }) =>
    request<any>(`/api/routine/item/${itemId}/action`, { method: 'POST', body: JSON.stringify(payload) }),

  // Appointments & Medications
  getAppointments: () => request<{ appointments: any[] }>('/api/reminders/appointments'),
  createAppointment: (payload: any) =>
    request<any>('/api/reminders/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAppointment: (id: number, payload: any) =>
    request<any>(`/api/reminders/appointments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getMedications: () => request<{ medications: any[] }>('/api/reminders/medications'),
  createMedication: (payload: any) =>
    request<any>('/api/reminders/medications', { method: 'POST', body: JSON.stringify(payload) }),
  toggleMedication: (id: number, time_slot: string, taken: boolean) =>
    request<any>(`/api/reminders/medications/${id}/toggle`, { method: 'POST', body: JSON.stringify({ time_slot, taken }) }),

  // Assistant
  getChatHistory: () => request<{ messages: any[] }>('/api/assistant/history'),
  sendChat: (message: string) => request<any>('/api/assistant/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  clearChat: () => request<any>('/api/assistant/history', { method: 'DELETE' }),

  // History & UNDO
  getHealthHistory: () => request<{ events: any[] }>('/api/history'),
  undoHistoryEvent: (eventId: number) => request<any>(`/api/history/undo/${eventId}`, { method: 'POST' }),
  verifyMedicalCorrection: (payload: { condition_id: number; corrected_name?: string; corrected_status?: string; is_active?: boolean; verification_note: string }) =>
    request<any>('/api/history/verify-medical-correction', { method: 'POST', body: JSON.stringify(payload) }),
};
