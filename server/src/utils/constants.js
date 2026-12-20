export const EXPENSE_CATEGORIES = [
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

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Gifts',
  'Other',
];

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Bank'];

export const TRANSACTION_TYPES = ['income', 'expense'];

export const DEFAULT_CURRENCY = 'INR';
export const REPORTING_TIMEZONE = 'Asia/Kolkata';

export function isValidCategoryForType(type, category) {
  if (type === 'income') {
    return INCOME_CATEGORIES.includes(category);
  }
  if (type === 'expense') {
    return EXPENSE_CATEGORIES.includes(category);
  }
  return false;
}
