import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExpenseChart } from '../../../components/charts/ExpenseChart';
import { TrendChart } from '../../../components/charts/TrendChart';
import { Button } from '../../../components/ui/Button';
import { LoadingState } from '../../../components/ui/LoadingState';
import { MonthYearPicker } from '../../../components/ui/MonthYearPicker';
import { getCurrentISTMonthYear, MONTH_NAMES } from '../../../lib/formatters';
import { fetchDashboardSummary } from '../api/dashboardApi';
import { BudgetOverview } from '../components/BudgetOverview';
import { RecentTransactions } from '../components/RecentTransactions';
import { SummaryCard } from '../components/SummaryCard';

export function DashboardPage() {
  const [period, setPeriod] = useState(getCurrentISTMonthYear);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard', period.year, period.month],
    queryFn: () => fetchDashboardSummary(period),
  });

  const periodLabel = `${MONTH_NAMES[period.month - 1]} ${period.year}`;

  return (
    <div className="space-y-6">
      {/* Top toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Overview — {periodLabel}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time financial metrics computed from your transactions
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker
            month={period.month}
            year={period.year}
            onChange={setPeriod}
          />
          <Link to="/app/transactions?new=1">
            <Button>
              <Plus className="w-4 h-4" />
              <span>Add Transaction</span>
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Crunching your financial dashboard..." />
      ) : isError ? (
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
            Unable to load dashboard summary.
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <SummaryCard
              title="Net Balance"
              amountPaise={data.lifetimeBalance}
              subtitle="Lifetime income minus expenses"
              icon={Landmark}
              tone="indigo"
            />
            <SummaryCard
              title="Monthly Income"
              amountPaise={data.income}
              subtitle={`Total received in ${MONTH_NAMES[period.month - 1]}`}
              icon={ArrowDownLeft}
              tone="emerald"
            />
            <SummaryCard
              title="Monthly Expenses"
              amountPaise={data.expenses}
              subtitle={`Total spent in ${MONTH_NAMES[period.month - 1]}`}
              icon={ArrowUpRight}
              tone="rose"
            />
            <SummaryCard
              title="Net Cash Flow"
              amountPaise={data.netCashFlow}
              subtitle="Selected month savings"
              icon={TrendingUp}
              tone={data.netCashFlow >= 0 ? 'emerald' : 'amber'}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TrendChart data={data.monthlyTrend} />
            <ExpenseChart data={data.expenseBreakdown} />
          </div>

          {/* Recent transactions + budget overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RecentTransactions transactions={data.recentTransactions} />
            <BudgetOverview budgets={data.budgetOverview} />
          </div>

          {/* AI Insights quick strip */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-600/10 via-violet-600/10 to-emerald-500/10 border border-indigo-200/70 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Groq AI Financial Insights
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Ask questions about your spending, generate a monthly report, or inspect unusual patterns.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/ai/assistant">
                <Button size="sm" variant="secondary">
                  AI Assistant
                </Button>
              </Link>
              <Link to="/app/ai/insights">
                <Button size="sm">Spending Insights</Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
