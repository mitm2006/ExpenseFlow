import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../../../app/providers/ToastProvider';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { LoadingState } from '../../../components/ui/LoadingState';
import { useDebounce } from '../../../hooks/useDebounce';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { MONTH_NAMES } from '../../../lib/formatters';
import { useMeta } from '../../../lib/metaApi';
import {
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
} from '../api/transactionsApi';
import { TransactionParser } from '../../ai/components/TransactionParser';
import { TransactionForm } from '../components/TransactionForm';
import { TransactionTable } from '../components/TransactionTable';

export function TransactionsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data: meta } = useMeta();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [filters, setFilters] = useState({
    type: '',
    category: '',
    paymentMethod: '',
    month: '',
    year: '',
    sortBy: 'date',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [draftTx, setDraftTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingTx(null);
      setIsFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const queryParams = {
    ...filters,
    search: debouncedSearch,
    ...(filters.month && !filters.year ? { year: new Date().getFullYear() } : {}),
  };

  // Only send month & year when both are selected
  const effectiveParams = {
    type: queryParams.type,
    category: queryParams.category,
    paymentMethod: queryParams.paymentMethod,
    search: queryParams.search,
    sortBy: queryParams.sortBy,
    sortOrder: queryParams.sortOrder,
    page: queryParams.page,
    limit: queryParams.limit,
    ...(filters.month && filters.year ? { month: filters.month, year: filters.year } : {}),
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['transactions', effectiveParams],
    queryFn: () => fetchTransactions(effectiveParams),
  });

  const invalidateFinanceQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
  };

  const createMutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: () => {
      invalidateFinanceQueries();
      toast.success('Transaction added successfully.');
      setIsFormOpen(false);
      setDraftTx(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateTransaction(id, payload),
    onSuccess: () => {
      invalidateFinanceQueries();
      toast.success('Transaction updated successfully.');
      setIsFormOpen(false);
      setEditingTx(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: () => {
      invalidateFinanceQueries();
      toast.success('Transaction deleted.');
      setDeletingTx(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleSave = async (payload) => {
    if (editingTx) {
      await updateMutation.mutateAsync({ id: editingTx.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const allCategories = Array.from(
    new Set([...(meta?.expenseCategories || []), ...(meta?.incomeCategories || [])])
  );
  const categoryOptions =
    filters.type === 'income'
      ? meta?.incomeCategories || []
      : filters.type === 'expense'
        ? meta?.expenseCategories || []
        : allCategories;

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters({
      type: '',
      category: '',
      paymentMethod: '',
      month: '',
      year: '',
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const pagination = data?.pagination || { page: 1, totalPages: 0, total: 0, limit: 10 };

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            All Transactions
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search, filter, and manage your financial ledger
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTx(null);
            setDraftTx(null);
            setIsFormOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Transaction</span>
        </Button>
      </div>

      {/* AI natural language quick parser */}
      <TransactionParser
        onParsedDraft={(draft) => {
          setEditingTx(null);
          setDraftTx(draft);
          setIsFormOpen(true);
        }}
      />

      {/* Filters card */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search description, category, or notes..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setFilters((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={filters.type}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, type: e.target.value, category: '', page: 1 }))
            }
            aria-label="Filter by type"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))
            }
            aria-label="Filter by category"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={filters.month}
            onChange={(e) => {
              const monthVal = e.target.value;
              setFilters((prev) => ({
                ...prev,
                month: monthVal,
                year: monthVal ? prev.year || String(currentYear) : '',
                page: 1,
              }));
            }}
            aria-label="Filter by month"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Months</option>
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={String(idx + 1)}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={filters.year}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                year: e.target.value,
                month: e.target.value ? prev.month || '1' : '',
                page: 1,
              }))
            }
            aria-label="Filter by year"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.paymentMethod}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, paymentMethod: e.target.value, page: 1 }))
              }
              aria-label="Filter by payment method"
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Methods</option>
              {(meta?.paymentMethods || ['UPI', 'Cash', 'Card', 'Bank']).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
              }}
              aria-label="Sort transactions"
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="date:desc">Newest Date</option>
              <option value="date:asc">Oldest Date</option>
              <option value="amountPaise:desc">Highest Amount</option>
              <option value="amountPaise:asc">Lowest Amount</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset filters
          </button>
        </div>
      </Card>

      {/* Table card */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <LoadingState label="Loading transactions..." />
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-rose-600 dark:text-rose-400">
              Failed to load transactions.
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <TransactionTable
              transactions={data.transactions}
              onEdit={(tx) => {
                setEditingTx(tx);
                setIsFormOpen(true);
              }}
              onDelete={(tx) => setDeletingTx(tx)}
              onAddNew={() => {
                setEditingTx(null);
                setIsFormOpen(true);
              }}
            />

            {pagination.total > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <p>
                  Showing page <span className="font-semibold text-slate-800 dark:text-slate-200">{pagination.page}</span> of{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{pagination.totalPages}</span>{' '}
                  ({pagination.total} total records)
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <TransactionForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTx(null);
          setDraftTx(null);
        }}
        initialData={editingTx}
        draftData={draftTx}
        onSubmit={handleSave}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => deletingTx && deleteMutation.mutate(deletingTx.id)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTx?.description}"? This will update your balance and budget tracking immediately.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
