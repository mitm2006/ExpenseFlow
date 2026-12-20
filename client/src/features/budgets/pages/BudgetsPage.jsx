import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PiggyBank, Plus } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../../../app/providers/ToastProvider';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingState } from '../../../components/ui/LoadingState';
import { MonthYearPicker } from '../../../components/ui/MonthYearPicker';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { formatPaiseToINR, getCurrentISTMonthYear, MONTH_NAMES } from '../../../lib/formatters';
import { createBudget, deleteBudget, fetchBudgets, updateBudget } from '../api/budgetsApi';
import { BudgetCard } from '../components/BudgetCard';
import { BudgetForm } from '../components/BudgetForm';

export function BudgetsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [period, setPeriod] = useState(getCurrentISTMonthYear);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudget, setDeletingBudget] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['budgets', period.year, period.month],
    queryFn: () => fetchBudgets(period),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createMutation = useMutation({
    mutationFn: createBudget,
    onSuccess: () => {
      invalidate();
      toast.success('Budget created successfully.');
      setIsFormOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateBudget(id, payload),
    onSuccess: () => {
      invalidate();
      toast.success('Budget updated successfully.');
      setIsFormOpen(false);
      setEditingBudget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBudget,
    onSuccess: () => {
      invalidate();
      toast.success('Budget deleted.');
      setDeletingBudget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleSave = async (payload) => {
    if (editingBudget) {
      await updateMutation.mutateAsync({ id: editingBudget.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const summary = data?.summary || {
    totalBudgetPaise: 0,
    totalSpentPaise: 0,
    totalRemainingPaise: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Budgets — {MONTH_NAMES[period.month - 1]} {period.year}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor category spending against your monthly limits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker month={period.month} year={period.year} onChange={setPeriod} />
          <Button
            onClick={() => {
              setEditingBudget(null);
              setIsFormOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Set Budget</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Loading monthly budgets..." />
      ) : isError ? (
        <div className="p-8 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
          <p className="text-sm text-rose-600 dark:text-rose-400">Unable to load budgets.</p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Budgeted
              </p>
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {formatPaiseToINR(summary.totalBudgetPaise)}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Spent
              </p>
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {formatPaiseToINR(summary.totalSpentPaise)}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Remaining
              </p>
              <p
                className={`font-display text-2xl font-bold mt-1.5 ${
                  summary.totalRemainingPaise < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatPaiseToINR(summary.totalRemainingPaise)}
              </p>
            </Card>
          </div>

          {data.budgets.length === 0 ? (
            <Card>
              <EmptyState
                icon={PiggyBank}
                title={`No budgets for ${MONTH_NAMES[period.month - 1]} ${period.year}`}
                description="Create category budgets to track spending utilization and spot overages early."
                action={
                  <Button
                    onClick={() => {
                      setEditingBudget(null);
                      setIsFormOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    Create First Budget
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {data.budgets.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  onEdit={(item) => {
                    setEditingBudget(item);
                    setIsFormOpen(true);
                  }}
                  onDelete={(item) => setDeletingBudget(item)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <BudgetForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBudget(null);
        }}
        initialData={editingBudget}
        defaultPeriod={period}
        onSubmit={handleSave}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        onClose={() => setDeletingBudget(null)}
        onConfirm={() => deletingBudget && deleteMutation.mutate(deletingBudget.id)}
        title="Delete Budget"
        message={`Delete the ${deletingBudget?.category} budget for ${
          deletingBudget ? MONTH_NAMES[deletingBudget.month - 1] : ''
        } ${deletingBudget?.year || ''}?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
