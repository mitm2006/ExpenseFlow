export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatPaiseToINR(paise) {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);
  const hasFraction = absPaise % 100 !== 0;

  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absPaise / 100);

  return isNegative ? `-${formatted}` : formatted;
}

export function paiseToInputString(paise) {
  if (!Number.isFinite(paise)) return '';
  const whole = Math.floor(paise / 100);
  const remainder = paise % 100;
  if (remainder === 0) return String(whole);
  return `${whole}.${String(remainder).padStart(2, '0')}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${SHORT_MONTH_NAMES[m - 1]} ${y}`;
}

export function getCurrentISTDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getCurrentISTMonthYear() {
  const today = getCurrentISTDate();
  const [year, month] = today.split('-').map(Number);
  return { month, year };
}
