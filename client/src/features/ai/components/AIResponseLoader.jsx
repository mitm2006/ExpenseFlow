import { Sparkles } from 'lucide-react';

export function AIResponseLoader({ label = 'Analyzing your financial data with Groq AI...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
        <Sparkles className="w-6 h-6 animate-pulse" />
        <span className="absolute inset-0 rounded-2xl border-2 border-indigo-500/30 border-t-indigo-600 animate-spin" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Calculations are verified by ExpenseFlow before generating insights.
      </p>
    </div>
  );
}
