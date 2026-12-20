import { useState } from 'react';
import { MonthYearPicker } from '../../../components/ui/MonthYearPicker';
import { getCurrentISTMonthYear, MONTH_NAMES } from '../../../lib/formatters';
import { AIChat } from '../components/AIChat';

export function AIAssistantPage() {
  const [period, setPeriod] = useState(getCurrentISTMonthYear);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            AI Financial Assistant — {MONTH_NAMES[period.month - 1]} {period.year}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask natural-language questions backed by your verified financial data
          </p>
        </div>
        <MonthYearPicker month={period.month} year={period.year} onChange={setPeriod} />
      </div>

      <AIChat period={period} />
    </div>
  );
}
