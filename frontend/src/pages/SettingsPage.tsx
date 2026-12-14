import React, { useEffect, useState } from 'react';
import { Settings, ShieldCheck, KeyRound, Moon, Type, Trash2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DemoWalkthrough } from '../components/DemoWalkthrough';

export const SettingsPage: React.FC = () => {
  const { user, profile, darkMode, largeText, toggleDarkMode, toggleLargeText, refreshProfile, logout } = useAuth();
  const [aiPref, setAiPref] = useState('auto');
  const [allowDocs, setAllowDocs] = useState(false);
  const [allowChat, setAllowChat] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [msg, setMsg] = useState('');
  const [healthInfo, setHealthInfo] = useState<any | null>(null);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.health().then(setHealthInfo).catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      setAiPref(profile.ai_provider_preference || 'auto');
      setAllowDocs(Boolean(profile.allow_external_ai_for_docs));
      setAllowChat(Boolean(profile.allow_external_ai_for_chat));
    }
  }, [profile]);

  const handleSaveAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const payload: Record<string, any> = {
      ai_provider_preference: aiPref,
      allow_external_ai_for_docs: allowDocs,
      allow_external_ai_for_chat: allowChat,
      change_reason: 'Updated AI & privacy consent settings',
    };
    if (geminiKey.trim()) payload.custom_gemini_key = geminiKey.trim();
    if (openaiKey.trim()) payload.custom_openai_key = openaiKey.trim();
    await api.updateProfile(payload);
    setGeminiKey('');
    setOpenaiKey('');
    await refreshProfile();
    setMsg('AI provider & privacy consent settings saved.');
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and all medical records? This cannot be reversed.')) return;
    try {
      await api.deleteAccount();
      logout();
      navigate('/');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Settings className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            Settings, AI Setup & Privacy
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Configure accessibility, external LLM API keys, data consent, and privacy controls.
          </p>
        </div>

        <button onClick={() => setWalkthroughOpen(true)} className="undo-btn-secondary py-2 text-xs">
          <Sparkles className="h-4 w-4" /> Open 10-Step Demo Walkthrough
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {msg}
        </div>
      )}

      {/* Accessibility & Appearance */}
      <div className="undo-card space-y-4 p-6">
        <h2 className="text-base font-bold">Accessibility & Appearance</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            onClick={toggleDarkMode}
            className="flex items-center justify-between rounded-xl border border-gray-200 p-4 text-left hover:bg-emerald-50/40 dark:border-emerald-800/30"
          >
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <div>
                <div className="text-sm font-bold">Dark Mode</div>
                <div className="text-xs text-gray-500">{darkMode ? 'Enabled' : 'Warm Light Mode'}</div>
              </div>
            </div>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
              {darkMode ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            onClick={toggleLargeText}
            className="flex items-center justify-between rounded-xl border border-gray-200 p-4 text-left hover:bg-emerald-50/40 dark:border-emerald-800/30"
          >
            <div className="flex items-center gap-3">
              <Type className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <div>
                <div className="text-sm font-bold">Large Easy-Read Text</div>
                <div className="text-xs text-gray-500">Recommended for elderly & low-vision ease</div>
              </div>
            </div>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
              {largeText ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* AI Setup & Consent */}
      <form onSubmit={handleSaveAI} className="undo-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <KeyRound className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            AI Provider Setup & Consent
          </h2>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
            {profile?.has_gemini_key || profile?.has_openai_key ? 'API Key Configured' : 'Demo / Local Engine Mode'}
          </span>
        </div>

        <p className="text-xs text-gray-600 dark:text-gray-300">
          When no external API key is provided (or consent is off), UNDO transparently uses its built-in clinical safety engine, browser Tesseract OCR, and local parser without faking AI responses.
          Database backend: <strong>{healthInfo?.database_backend || 'sqlite_local'}</strong>.
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">AI Mode Preference</label>
            <select value={aiPref} onChange={(e) => setAiPref(e.target.value)} className="undo-input">
              <option value="auto">Auto (Use API key if consented)</option>
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="demo_local">Local Clinical Engine Only</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Gemini API Key {profile?.masked_gemini_key ? `(${profile.masked_gemini_key})` : ''}
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste optional Gemini key"
              className="undo-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              OpenAI API Key {profile?.masked_openai_key ? `(${profile.masked_openai_key})` : ''}
            </label>
            <input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="Paste optional OpenAI key"
              className="undo-input"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={allowDocs}
              onChange={(e) => setAllowDocs(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
            I consent to sending extracted medical document text to my chosen external AI provider for plain-English explanation.
          </label>
          <label className="flex items-center gap-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={allowChat}
              onChange={(e) => setAllowChat(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
            I consent to using my chosen external AI provider in UNDO AI Assistant.
          </label>
        </div>

        <button type="submit" className="undo-btn-primary text-xs">
          <ShieldCheck className="h-4 w-4" /> Save Privacy & AI Settings
        </button>
      </form>

      {/* Account Privacy & Deletion */}
      <div className="undo-card border-red-200/70 p-6 dark:border-red-900/40">
        <h2 className="text-base font-bold text-red-800 dark:text-red-300">Data Privacy & Account Deletion</h2>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
          Your medical documents and profile data are private to your account. You can permanently delete your account and all stored records anytime.
        </p>
        <button
          onClick={handleDeleteAccount}
          disabled={user?.is_demo}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
        >
          <Trash2 className="h-4 w-4" />
          {user?.is_demo ? 'Account Deletion Disabled in Shared Demo Profile' : 'Permanently Delete My Account & Medical Data'}
        </button>
      </div>

      <DemoWalkthrough open={walkthroughOpen} onClose={() => setWalkthroughOpen(false)} />
    </div>
  );
};
