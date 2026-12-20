import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { MonthYearPicker } from '../../../components/ui/MonthYearPicker';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { getCurrentISTMonthYear, MONTH_NAMES } from '../../../lib/formatters';
import { AIReport } from '../components/AIReport';
import { AIResponseLoader } from '../components/AIResponseLoader';
import { fetchMonthlyReport } from '../services/aiApi';

export function MonthlyReportPage() {
  const [period, setPeriod] = useState(getCurrentISTMonthYear);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['ai-monthly-report', period.year, period.month],
    queryFn: () => fetchMonthlyReport(period),
    staleTime: 60_000,
    retry: false,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            AI Monthly Report — {MONTH_NAMES[period.month - 1]} {period.year}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Executive summary, positive habits, risks, and recommendations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker month={period.month} year={period.year} onChange={setPeriod} />
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Regenerate</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <AIResponseLoader label={`Generating monthly report for ${MONTH_NAMES[period.month - 1]} ${period.year}...`} />
      ) : isError ? (
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
            {getApiErrorMessage(error, 'Unable to generate AI monthly report.')}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : (
        <AIReport data={data} />
      )}
    </div>
  );
}
