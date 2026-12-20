import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';

const ROUTE_TITLES = {
  '/app/dashboard': {
    title: 'Financial Dashboard',
    subtitle: 'Track cash flow, spending distribution, and monthly budgets',
  },
  '/app/transactions': {
    title: 'Transactions',
    subtitle: 'Record, filter, and manage your income and expenses',
  },
  '/app/budgets': {
    title: 'Monthly Budgets',
    subtitle: 'Set category spending caps and monitor utilization',
  },
  '/app/ai/assistant': {
    title: 'AI Financial Assistant',
    subtitle: 'Ask questions grounded in your personal financial records',
  },
  '/app/ai/report': {
    title: 'AI Monthly Report',
    subtitle: 'Automated monthly summary, highlights, and action items',
  },
  '/app/ai/budget-advisor': {
    title: 'AI Budget Advisor',
    subtitle: 'Personalized budget recommendations powered by Groq AI',
  },
  '/app/ai/insights': {
    title: 'AI Spending Insights',
    subtitle: 'Unusual spending patterns and budget alerts explained',
  },
  '/app/settings': {
    title: 'Preferences & Settings',
    subtitle: 'Manage your profile, appearance, and reporting currency',
  },
};

export function Header({ onOpenSidebar }) {
  const location = useLocation();
  const meta = ROUTE_TITLES[location.pathname] || {
    title: 'ExpenseFlow',
    subtitle: 'Personal Finance Platform',
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-slate-50/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          INR (₹)
        </span>
        <ThemeToggle />
      </div>
    </header>
  );
}
