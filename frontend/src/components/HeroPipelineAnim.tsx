import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Cpu, Activity, Utensils, ShieldCheck, ArrowRight } from 'lucide-react';

const nodes = [
  {
    icon: FileText,
    title: '1. Medical Report',
    desc: 'OCR extracts conditions, meds & restrictions',
    color: 'bg-[#eaf3fc] text-[#2c88d9] dark:bg-sky-950 dark:text-sky-300',
  },
  {
    icon: Cpu,
    title: '2. UNDO Intelligence',
    desc: 'Cross-checks age, mobility, schedule & limits',
    color: 'bg-[#f1f6dc] text-[#789215] dark:bg-lime-950 dark:text-lime-300',
  },
  {
    icon: Activity,
    title: '3. Safe Exercise',
    desc: 'MET ranges & joint/pregnancy-safe workouts',
    color: 'bg-[#eaf3fc] text-[#2c88d9] dark:bg-sky-950 dark:text-sky-300',
  },
  {
    icon: Utensils,
    title: '4. Food & Diet',
    desc: 'GREEN/YELLOW/RED check for every meal',
    color: 'bg-[#f1f6dc] text-[#789215] dark:bg-lime-950 dark:text-lime-300',
  },
];

export const HeroPipelineAnim: React.FC = () => {
  return (
    <div className="undo-card p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf3fc] px-3.5 py-1 text-xs font-bold text-[#2574bd] dark:bg-sky-950 dark:text-sky-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          Live Adaptive Personalization Engine
        </span>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">One Profile • Six Connected Modules</span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {nodes.map((node, idx) => {
          const Icon = node.icon;
          return (
            <motion.div
              key={node.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.14, duration: 0.45 }}
              whileHover={{ y: -3 }}
              className="relative flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-[#f6f9fc] p-4 dark:border-slate-700/60 dark:bg-[#1b2530]"
            >
              <div>
                <div className={`mb-3 inline-flex rounded-2xl p-2.5 ${node.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-[#111315] dark:text-white">{node.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{node.desc}</p>
              </div>
              {idx < nodes.length - 1 && (
                <motion.div
                  animate={{ x: [0, 4, 0] }}
                  transition={{ repeat: Infinity, duration: 1.8, delay: idx * 0.25 }}
                  className="mt-3 hidden items-center gap-1 text-[11px] font-bold text-[#8ca91e] lg:flex"
                >
                  <span>Feeds next</span>
                  <ArrowRight className="h-3 w-3" />
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.65 }}
        className="mt-4 rounded-2xl bg-[#f1f6dc]/70 px-4 py-3 text-xs text-slate-800 dark:bg-lime-950/30 dark:text-lime-100"
      >
        <strong>Example:</strong> Report knee pain in chat or onboarding → UNDO immediately pauses Jumping Jacks, recalculates safe seated/low-impact options, updates today's schedule, and logs an auditable UNDO history entry.
      </motion.div>
    </div>
  );
};
