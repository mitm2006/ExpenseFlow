import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { getCurrentISTDate, paiseToInputString } from '../../../lib/formatters';
import { useMeta } from '../../../lib/metaApi';

export function TransactionForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  draftData,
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
  const incomeCategories = meta?.incomeCategories || [
    'Salary',
    'Freelance',
    'Investments',
    'Gifts',
    'Other',
  ];
  const paymentMethods = meta?.paymentMethods || ['UPI', 'Cash', 'Card', 'Bank'];

  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: 'Food',
    description: '',
    date: getCurrentISTDate(),
    paymentMethod: 'UPI',
    notes: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        type: initialData.type,
        amount: paiseToInputString(initialData.amountPaise),
        category: initialData.category,
        description: initialData.description,
        date: initialData.date,
        paymentMethod: initialData.paymentMethod,
        notes: initialData.notes || '',
      });
    } else if (draftData) {
      setForm({
        type: draftData.type || 'expense',
        amount: draftData.amount !== undefined ? String(draftData.amount) : '',
        category: draftData.category || expenseCategories[0] || 'Food',
        description: draftData.description || '',
        date: draftData.date || getCurrentISTDate(),
        paymentMethod: draftData.paymentMethod || paymentMethods[0] || 'UPI',
        notes: draftData.notes || '',
      });
    } else {
      setForm({
        type: 'expense',
        amount: '',
        category: expenseCategories[0] || 'Food',
        description: '',
        date: getCurrentISTDate(),
        paymentMethod: paymentMethods[0] || 'UPI',
        notes: '',
      });
    }
  }, [isOpen, initialData, draftData]);

  const categories = form.type === 'income' ? incomeCategories : expenseCategories;

  const handleTypeChange = (nextType) => {
    const nextList = nextType === 'income' ? incomeCategories : expenseCategories;
    const nextCategory = nextList.includes(form.category) ? form.category : nextList[0];
    setForm((prev) => ({ ...prev, type: nextType, category: nextCategory }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const rawAmount = form.amount.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(rawAmount) || Number(rawAmount) <= 0) {
      setError('Enter a valid positive amount with up to 2 decimal places.');
      return;
    }
    if (!form.description.trim()) {
      setError('Description is required.');
      return;
    }
    if (!form.date) {
      setError('Date is required.');
      return;
    }

    try {
      await onSubmit({
        type: form.type,
        amount: rawAmount,
        category: form.category,
        description: form.description.trim(),
        date: form.date,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim(),
      });
    } catch (err) {
      setError(err?.message || 'Unable to save transaction.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        initialData
          ? 'Edit Transaction'
          : draftData
            ? 'Confirm Parsed Transaction'
            : 'Add Transaction'
      }
      subtitle={
        draftData
          ? 'Review and edit AI-extracted fields before saving'
          : 'All amounts are recorded in Indian Rupees (INR)'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Type segmented control */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {['expense', 'income'].map((typeOption) => {
            const active = form.type === typeOption;
            return (
              <button
                key={typeOption}
                type="button"
                onClick={() => handleTypeChange(typeOption)}
                className={`py-2 rounded-lg text-sm font-semibold capitalize transition-all cursor-pointer ${
                  active
                    ? typeOption === 'income'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {typeOption}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Amount (₹) *
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="e.g. 850.50"
              value={form.amount}
              onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Date *
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Payment Method *
            </label>
            <select
              value={form.paymentMethod}
              onChange={(e) => setForm((prev) => ({ ...prev, paymentMethod: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Description *
          </label>
          <input
            type="text"
            maxLength={140}
            placeholder="e.g. Monthly groceries or Client invoice"
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Notes (optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            placeholder="Additional details..."
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {initialData ? 'Save Changes' : 'Add Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
