import { AlertTriangle, Flame, Info, Lightbulb, ShieldCheck } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';

export function SpendingInsights({ data }) {
  const { headline, insights = [], anomalies = [] } = data;

  const severityStyles = {
    critical: {
      badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
      border: 'border-rose-200/80 dark:border-rose-900/60',
      icon: Flame,
    },
    warning: {
      badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300',
      border: 'border-amber-200/80 dark:border-amber-900/60',
      icon: AlertTriangle,
    },
    info: {
      badge: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
      border: 'border-slate-200/80 dark:border-slate-800',
      icon: Info,
    },
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Pattern Summary
          </h3>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {anomalies.length} verified observation{anomalies.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">{headline}</p>
      </Card>

      {insights.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title="No unusual spending patterns detected"
            description="Your recorded activity for this month looks steady with no flagged spikes or overages."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight, idx) => {
            const style = severityStyles[insight.severity] || severityStyles.info;
            const Icon = style.icon;
            return (
              <Card key={idx} className={`p-5 border ${style.border} flex flex-col justify-between gap-4`}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`p-2 rounded-xl ${style.badge}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {insight.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {insight.category}
                        </p>
                      </div>
                    </div>
                    <span className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${style.badge}`}>
                      {insight.severity}
                    </span>
                  </div>

                  {insight.verifiedMetric && (
                    <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Verified Metric: {insight.verifiedMetric}
                    </div>
                  )}

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {insight.explanation}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-indigo-700 dark:text-indigo-300">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{insight.suggestedAction}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
