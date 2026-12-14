import React, { useEffect, useState, useRef } from 'react';
import { Bot, Send, ShieldAlert, Trash2, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const QUICK_PROMPTS = [
  'I cannot do jumping jacks because my knees hurt.',
  'Can I eat mango?',
  'I missed my exercise today.',
  'I have only 10 minutes today.',
  'What are my upcoming appointments?',
];

export const ChatbotPage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = async () => {
    try {
      const res = await api.getChatHistory();
      setMessages(res.messages || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setInput('');
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: clean }]);
    try {
      const res = await api.sendChat(clean);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: res.reply,
          actions_taken: res.actions_taken,
          safety_flag: res.safety_flag,
          mode: res.mode,
        },
      ]);
      if (res.actions_taken?.length > 0) {
        await refreshProfile();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-9.5rem)] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Bot className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            UNDO AI ASSISTANT
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            Synced with {user?.full_name}'s confirmed profile •{' '}
            {profile?.allow_external_ai_for_chat && (profile?.has_gemini_key || profile?.has_openai_key)
              ? 'External LLM + Clinical Safety Layer'
              : 'Local Clinical Safety Engine (Demo / Private Mode)'}
          </p>
        </div>

        <button
          onClick={async () => {
            await api.clearChat();
            setMessages([]);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:border-emerald-800/30 dark:text-gray-300"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear Chat
        </button>
      </div>

      {/* Prominent Medical Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-600/30 dark:bg-amber-950/30 dark:text-amber-100">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <span>
          <strong>Medical Disclaimer:</strong> UNDO AI Assistant does not diagnose diseases, prescribe/adjust medications, or replace licensed medical professionals. If you experience chest pain, trouble breathing, fainting, or severe bleeding, call emergency services immediately.
        </span>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-800/15 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 dark:border-emerald-400/20 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            <Sparkles className="h-3 w-3" /> {q}
          </button>
        ))}
      </div>

      {/* Messages Container */}
      <div className="undo-card flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 && (
          <div className="mx-auto max-w-lg py-10 text-center text-sm text-gray-500">
            Ask UNDO AI anything about your health routine, food suitability, medical terms, or tap one of the example prompts above to watch your plan adapt live.
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-emerald-800 text-white dark:bg-emerald-600'
                  : m.safety_flag === 'emergency'
                  ? 'border-2 border-red-500 bg-red-50 text-red-950 dark:bg-red-950/50 dark:text-red-100'
                  : 'border border-emerald-900/10 bg-emerald-50/60 text-gray-900 dark:border-emerald-400/15 dark:bg-[#0e1915] dark:text-gray-100'
              }`}
            >
              {m.content}

              {m.actions_taken?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-emerald-800/15 pt-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  {m.actions_taken.map((a: any, i: number) => (
                    <span key={i} className="rounded-md bg-white/80 px-2 py-0.5 dark:bg-emerald-900/60">
                      Action: {a.type.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell UNDO AI how you feel today, ask about a food, or adjust your schedule..."
          className="undo-input"
        />
        <button type="submit" disabled={sending || !input.trim()} className="undo-btn-primary shrink-0 px-6">
          <Send className="h-4 w-4" />
          {sending ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
};
