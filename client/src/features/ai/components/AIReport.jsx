import { AlertCircle, CheckCircle2, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { ExpenseChart } from '../../../components/charts/ExpenseChart';
import { Card } from '../../../components/ui/Card';
import { formatPaiseToINR } from '../../../lib/formatters';

export function AIReport({ data }) {
  const { period, metrics, report } = data;

  // Convert rupee category breakdown back to paise so ExpenseChart reuses exact INR formatter
  const chartBreakdown = (metrics.categoryBreakdown || []).map((c) => ({
    ...c,
    amountPaise: Math.round(c.amount * 100),
  }));

  return (
    <div className="space-y-6">
      {/* Verified financial metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Monthly Income
          </p>
          <p className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">
            {formatPaiseToINR(Math.round(metrics.income * 100))}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Monthly Expenses
          </p>
          <p className="font-display text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1.5">
            {formatPaiseToINR(Math.round(metrics.expenses * 100))}
          </p>
          {metrics.expenseChangePercent !== null && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              {metrics.expenseChangePercent > 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
              )}
              {metrics.expenseChangePercent > 0 ? '+' : ''}
              {metrics.expenseChangePercent}% vs {period.previousMonthLabel}
            </p>
          )}
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Net Cash Flow
          </p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            {formatPaiseToINR(Math.round(metrics.balance * 100))}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Top Category
          </p>
          <p className="font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1.5">
            {metrics.topCategory ? metrics.topCategory.category : 'None'}
          </p>
          {metrics.topCategory && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {formatPaiseToINR(Math.round(metrics.topCategory.amount * 100))} ({metrics.topCategory.percentage}%)
            </p>
          )}
        </Card>
      </div>

      {/* Executive summary */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            AI Executive Summary — {period.label}
          </h3>
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
            AI Generated
          </span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {report.summary}
        </p>
      </Card>

      {/* Chart + Habits/Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ExpenseChart data={chartBreakdown} />

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm mb-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>Positive Financial Habits</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {report.positiveHabits.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-1">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm mb-3">
              <AlertCircle className="w-4 h-4" />
              <span>Areas Requiring Attention</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {report.attentionAreas.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-500 mt-1">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Recommendations */}
      <Card className="p-6">
        <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm mb-3">
          <Lightbulb className="w-4 h-4" />
          <span>Actionable Recommendations</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300"
            >
              {rec}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
