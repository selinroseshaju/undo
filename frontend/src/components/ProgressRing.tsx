import React from 'react';

interface ProgressRingProps {
  planned: number;
  completed: number;
  size?: number;
  strokeWidth?: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  planned,
  completed,
  size = 132,
  strokeWidth = 11,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-emerald-100 dark:text-emerald-950"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-emerald-600 transition-all duration-700 ease-out dark:text-emerald-400"
        />
      </svg>
      <div className="absolute flex flex-col items-center text-center">
        <span className="text-2xl font-bold text-gray-900 dark:text-white">{pct}%</span>
        <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
          {completed}/{planned} min
        </span>
      </div>
    </div>
  );
};
