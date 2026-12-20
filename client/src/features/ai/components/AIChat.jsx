import { Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { askAssistant } from '../services/aiApi';
import { ChatMessage } from './ChatMessage';

const SUGGESTED_QUESTIONS = [
  'Analyze my spending this month.',
  'Where am I spending most of my money?',
  'Compare this month with last month.',
  'Am I exceeding any monthly budgets?',
  'How can I save more money?',
];

export function AIChat({ period }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am ExpenseFlow’s AI Financial Assistant. Ask me anything about your income, category spending, monthly comparisons, or budget progress.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (trimmed.length < 2 || isSending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: trimmed };
    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const result = await askAssistant({
        question: trimmed,
        month: period.month,
        year: period.year,
        history: historyForApi,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: result.answer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          isError: true,
          content: getApiErrorMessage(err, 'Unable to reach AI assistant right now.'),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <Card className="flex flex-col h-[620px] overflow-hidden">
      {/* Suggested prompts bar */}
      <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Suggested questions</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => sendQuestion(q)}
              className="text-xs px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}

        {isSending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pl-11">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:150ms]" />
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:300ms]" />
            <span className="ml-1">Thinking with your financial context...</span>
          </div>
        )}
      </div>

      {/* Input bar */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3"
      >
        <input
          type="text"
          maxLength={500}
          placeholder="Ask about your spending, budgets, or monthly comparison..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <Button type="submit" disabled={input.trim().length < 2 || isSending} isLoading={isSending}>
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Ask AI</span>
        </Button>
      </form>
    </Card>
  );
}
