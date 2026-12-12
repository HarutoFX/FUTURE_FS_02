import { Loader2 } from 'lucide-react';

export const LoadingState = ({ label = 'Loading...', fullScreen = false }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400 ${
        fullScreen ? 'min-h-screen bg-slate-50 dark:bg-slate-950' : 'py-16'
      }`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-slate-700 dark:text-slate-300" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
};
