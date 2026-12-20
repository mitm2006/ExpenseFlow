import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { MONTH_NAMES, paiseToInputString } from '../../../lib/formatters';
import { useMeta } from '../../../lib/metaApi';

export function BudgetForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  defaultPeriod,
  isSubmitting,
}) {
  const { data: meta } = useMeta();
  const expenseCategories = meta?.expenseCategories || [
    'Food',
    'Transport',
    'Shopping',
    'Bills',
    'Entertainment',
    'Healthcare',
    'Education',
    'Travel',
    'Other',
  ];

  const [form, setForm] = useState({
    category: 'Food',
    amount: '',
    month: defaultPeriod.month,
    year: defaultPeriod.year,
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        category: initialData.category,
        amount: paiseToInputString(initialData.amountPaise),
        month: initialData.month,
        year: initialData.year,
      });
    } else {
      setForm({
        category: expenseCategories[0] || 'Food',
        amount: '',
        month: defaultPeriod.month,
        year: defaultPeriod.year,
      });
    }
  }, [isOpen, initialData, defaultPeriod]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const rawAmount = form.amount.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(rawAmount) || Number(rawAmount) <= 0) {
      setError('Enter a valid positive amount with up to 2 decimal places.');
      return;
    }

    try {
      await onSubmit({
        category: form.category,
        amount: rawAmount,
        month: Number(form.month),
        year: Number(form.year),
      });
    } catch (err) {
      setError(err?.message || 'Unable to save budget.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Monthly Budget' : 'Create Monthly Budget'}
      subtitle="Budgets apply to expense transactions for the selected category and month"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Expense Category *
          </label>
          <select
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {expenseCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Monthly Limit (₹) *
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="e.g. 5000"
            value={form.amount}
            onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Month
            </label>
            <select
              value={form.month}
              onChange={(e) => setForm((prev) => ({ ...prev, month: Number(e.target.value) }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Year
            </label>
            <input
              type="number"
              min={2000}
              max={2100}
              value={form.year}
              onChange={(e) => setForm((prev) => ({ ...prev, year: Number(e.target.value) }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {initialData ? 'Save Changes' : 'Create Budget'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
