import { useMutation } from '@tanstack/react-query';
import { Check, Moon, Sun, User } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useToast } from '../../../app/providers/ToastProvider';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getApiErrorMessage } from '../../../lib/apiClient';
import { updateProfile } from '../api/settingsApi';

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      toast.success('Profile updated successfully.');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    mutation.mutate({ name: name.trim() });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Profile Information
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage your account display name and details
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={mutation.isPending}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Appearance
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
          Choose your preferred interface theme (persists across sessions)
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              id: 'light',
              label: 'Light Theme',
              description: 'Clean bright surfaces for daytime clarity',
              icon: Sun,
            },
            {
              id: 'dark',
              label: 'Dark Theme',
              description: 'Deep slate palette optimized for low-light focus',
              icon: Moon,
            },
          ].map(({ id, label, description, icon: Icon }) => {
            const active = theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTheme(id)}
                className={`flex items-start gap-3.5 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/10 ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div
                  className={`p-2 rounded-xl ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {label}
                    </span>
                    {active && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Currency & Regional Defaults
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          ExpenseFlow V1 records monetary amounts in integer paise and formats values in{' '}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Indian Rupees (INR · ₹)
          </span>{' '}
          using the <span className="font-semibold text-slate-800 dark:text-slate-200">Asia/Kolkata</span>{' '}
          reporting calendar.
        </p>
      </Card>
    </div>
  );
}
