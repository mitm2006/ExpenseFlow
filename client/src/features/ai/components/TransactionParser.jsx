import { Sparkles, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../../../app/providers/ToastProvider';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { parseNaturalLanguageTransaction } from '../services/aiApi';

export function TransactionParser({ onParsedDraft }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [isParsing, setIsParsing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (text.trim().length < 3 || isParsing) return;

    setIsParsing(true);
    try {
      const result = await parseNaturalLanguageTransaction(text.trim());
      onParsedDraft(result.draft);
      setText('');
      toast.success('Parsed! Review the details below and confirm to save.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not parse transaction text.'));
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/70 dark:from-indigo-950/30 dark:via-slate-900 dark:to-violet-950/30 border-indigo-200/70 dark:border-indigo-900/50">
      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Quick Entry with Groq AI</span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          maxLength={400}
          placeholder='Describe a transaction, e.g. "I spent 450 rupees on dinner through UPI yesterday"'
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isParsing}
          className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <Button type="submit" disabled={text.trim().length < 3 || isParsing} isLoading={isParsing}>
          <Wand2 className="w-4 h-4" />
          <span>Parse Draft</span>
        </Button>
      </form>
    </Card>
  );
}
