import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../../lib/formatters';

export function MonthYearPicker({ month, year, onChange }) {
  const handlePrev = () => {
    if (month === 1) {
      onChange({ month: 12, year: Math.max(2000, year - 1) });
    } else {
      onChange({ month: month - 1, year });
    }
  };

  const handleNext = () => {
    if (month === 12) {
      onChange({ month: 1, year: Math.min(2100, year + 1) });
    } else {
      onChange({ month: month + 1, year });
    }
  };

  const years = [];
  for (let y = year - 3; y <= year + 2; y += 1) {
    if (y >= 2000 && y <= 2100) years.push(y);
  }

  return (
    <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-xs">
      <button
        type="button"
        onClick={handlePrev}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        aria-label="Previous month"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <select
        value={month}
        onChange={(e) => onChange({ month: Number(e.target.value), year })}
        aria-label="Select month"
        className="bg-transparent text-sm font-medium text-slate-800 dark:text-slate-100 px-2 py-1 focus:outline-none cursor-pointer"
      >
        {MONTH_NAMES.map((name, idx) => (
          <option key={name} value={idx + 1} className="bg-white dark:bg-slate-900">
            {name}
          </option>
        ))}
      </select>

      <select
        value={year}
        onChange={(e) => onChange({ month, year: Number(e.target.value) })}
        aria-label="Select year"
        className="bg-transparent text-sm font-medium text-slate-800 dark:text-slate-100 px-2 py-1 focus:outline-none cursor-pointer"
      >
        {years.map((y) => (
          <option key={y} value={y} className="bg-white dark:bg-slate-900">
            {y}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleNext}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        aria-label="Next month"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
