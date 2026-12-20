export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs ${className}`}
    >
      {children}
    </div>
  );
}
