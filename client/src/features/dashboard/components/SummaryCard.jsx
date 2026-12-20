import { Card } from '../../../components/ui/Card';
import { formatPaiseToINR } from '../../../lib/formatters';

export function SummaryCard({
  title,
  amountPaise,
  subtitle,
  icon: Icon,
  tone = 'indigo',
}) {
  const tones = {
    indigo: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    emerald: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    rose: 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400',
    amber: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400',
  };

  return (
    <Card className="p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-2 truncate">
            {formatPaiseToINR(amountPaise)}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${tones[tone] || tones.indigo}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
