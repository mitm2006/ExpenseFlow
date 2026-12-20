import { AlertTriangle, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { formatPaiseToINR } from '../../../lib/formatters';

export function BudgetCard({ budget, onEdit, onDelete }) {
  const clampedWidth = Math.min(100, Math.max(0, budget.utilizationPercent));

  const statusMeta = {
    normal: {
      label: 'On Track',
      bar: 'bg-emerald-500',
      badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      icon: CheckCircle2,
    },
    high: {
      label: 'Near Limit',
      bar: 'bg-amber-500',
      badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300',
      icon: AlertTriangle,
    },
    exceeded: {
      label: 'Exceeded',
      bar: 'bg-rose-500',
      badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
      icon: AlertTriangle,
    },
  };

  const style = statusMeta[budget.status] || statusMeta.normal;
  const StatusIcon = style.icon;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">
            {budget.category}
          </h3>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full mt-1.5 ${style.badge}`}
          >
            <StatusIcon className="w-3 h-3" />
            {style.label} · {budget.utilizationPercent}%
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(budget)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors cursor-pointer"
            aria-label={`Edit ${budget.category} budget`}
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(budget)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
            aria-label={`Delete ${budget.category} budget`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
            style={{ width: `${clampedWidth}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Budget</p>
            <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatPaiseToINR(budget.amountPaise)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Spent</p>
            <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatPaiseToINR(budget.spentPaise)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-slate-500 dark:text-slate-400">Remaining</p>
            <p
              className={`font-semibold mt-0.5 ${
                budget.remainingPaise < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatPaiseToINR(budget.remainingPaise)}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
