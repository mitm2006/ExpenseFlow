import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../../../app/providers/ToastProvider';
import { Button } from '../../../components/ui/Button';
import { MonthYearPicker } from '../../../components/ui/MonthYearPicker';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { getCurrentISTMonthYear, MONTH_NAMES } from '../../../lib/formatters';
import { createBudget, updateBudget } from '../../budgets/api/budgetsApi';
import { BudgetForm } from '../../budgets/components/BudgetForm';
import { AIResponseLoader } from '../components/AIResponseLoader';
import { BudgetRecommendations } from '../components/BudgetRecommendations';
import { fetchBudgetSuggestions } from '../services/aiApi';

export function BudgetAdvisorPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [period, setPeriod] = useState(getCurrentISTMonthYear);
  const [selectedRec, setSelectedRec] = useState(null);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['ai-budget-advisor', period.year, period.month],
    queryFn: () => fetchBudgetSuggestions(period),
    staleTime: 60_000,
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (selectedRec?.existingId) {
        return updateBudget(selectedRec.existingId, payload);
      }
      return createBudget(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['ai-budget-advisor'] });
      toast.success('Budget updated based on your confirmation.');
      setSelectedRec(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleApplyRecommendation = (rec) => {
    setSelectedRec({
      existingId: rec.existingBudgetId || null,
      category: rec.category,
      amountPaise: Math.round(rec.suggestedBudgetRupees * 100),
      month: period.month,
      year: period.year,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            AI Budget Advisor — {MONTH_NAMES[period.month - 1]} {period.year}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Data-backed budget suggestions you can review and apply manually
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker month={period.month} year={period.year} onChange={setPeriod} />
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh Advice</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <AIResponseLoader label="Analyzing your spending patterns and budget utilization..." />
      ) : isError ? (
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
            {getApiErrorMessage(error, 'Unable to load budget recommendations.')}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : (
        <BudgetRecommendations data={data} onApplyRecommendation={handleApplyRecommendation} />
      )}

      <BudgetForm
        isOpen={Boolean(selectedRec)}
        onClose={() => setSelectedRec(null)}
        initialData={selectedRec}
        defaultPeriod={period}
        onSubmit={(payload) => saveMutation.mutateAsync(payload)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}
