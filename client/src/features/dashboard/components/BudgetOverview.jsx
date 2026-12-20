import { PiggyBank } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { formatPaiseToINR } from '../../../lib/formatters';

export function BudgetOverview({ budgets = [] }) {
  const barColors = {
    normal: 'bg-emerald-500',
    high: 'bg-amber-500',
    exceeded: 'bg-rose-500',
  };

  const badgeColors = {
    normal: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15',
    high: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15',
    exceeded: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15',
  };

  return (
    <Card className="p-5 sm:p-6 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Budget Utilization
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monthly category spending limits
          </p>
        </div>
        <Link
          to="/app/budgets"
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Manage
        </Link>
      </div>

      {budgets.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No budgets configured"
          description="Set monthly spending limits per category to track utilization here."
        />
      ) : (
        <div className="space-y-4">
          {budgets.map((budget) => {
            const clampedWidth = Math.min(100, Math.max(0, budget.utilizationPercent));
            return (
              <div key={budget.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {budget.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatPaiseToINR(budget.spentPaise)} / {formatPaiseToINR(budget.amountPaise)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        badgeColors[budget.status] || badgeColors.normal
                      }`}
                    >
                      {budget.utilizationPercent}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      barColors[budget.status] || barColors.normal
                    }`}
                    style={{ width: `${clampedWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
