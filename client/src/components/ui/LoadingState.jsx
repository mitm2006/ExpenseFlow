export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-9 h-9 border-3 border-indigo-500/30 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />
      <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
