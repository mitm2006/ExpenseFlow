import { ArrowRight, CheckCircle2, PiggyBank, Sparkles } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { formatPaiseToINR } from '../../../lib/formatters';

export function BudgetRecommendations({ data, onApplyRecommendation }) {
  const { overallAdvice, recommendations = [], budgets = [] } = data;

  const actionBadges = {
    decrease: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
    increase: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300',
    create: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    keep: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm mb-2">
          <Sparkles className="w-4 h-4" />
          <span>AI Budget Strategy</span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {overallAdvice}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
          Recommendations are advisory only. Click &ldquo;Review &amp; Apply&rdquo; to confirm any
          budget update manually.
        </p>
      </Card>

      {budgets.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Current Month Budget Snapshot
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {budgets.map((b) => (
              <div
                key={b.category}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800"
              >
                <div className="flex items-center justify-between text-sm font-medium">
                  <span>{b.category}</span>
                  <span className="text-xs text-slate-500">{b.utilizationPercent}% used</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Spent {formatPaiseToINR(Math.round(b.spent * 100))} of{' '}
                  {formatPaiseToINR(Math.round(b.limit * 100))}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {recommendations.length === 0 ? (
        <Card>
          <EmptyState
            icon={PiggyBank}
            title="No budget changes suggested"
            description="Record more transactions or set initial budgets to receive tailored budget recommendations."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec, idx) => (
            <Card key={`${rec.category}-${idx}`} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {rec.category}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                      actionBadges[rec.actionType] || actionBadges.keep
                    }`}
                  >
                    {rec.actionType}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-sm bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Current</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatPaiseToINR(Math.round(rec.currentBudgetRupees * 100))}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Suggested</p>
                    <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {formatPaiseToINR(Math.round(rec.suggestedBudgetRupees * 100))}
                    </p>
                  </div>
                  {rec.potentialMonthlySavingsRupees > 0 && (
                    <div className="ml-auto text-right">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Est. Savings</p>
                      <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatPaiseToINR(Math.round(rec.potentialMonthlySavingsRupees * 100))}
                      </p>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {rec.reason}
                </p>
              </div>

              {rec.actionType !== 'keep' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onApplyRecommendation(rec)}
                  className="w-full"
                >
                  Review &amp; Apply in Budgets
                </Button>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 py-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Current budget allocation looks balanced</span>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
