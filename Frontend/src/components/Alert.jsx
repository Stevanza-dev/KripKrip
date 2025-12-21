import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

export const Alert = ({ type = 'error', message, onClose }) => {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-900/50 dark:text-red-300',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-900/50 dark:text-emerald-300',
    warning: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/30 dark:border-amber-900/50 dark:text-amber-300',
    info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-900/50 dark:text-blue-300'
  };

  const Icon = type === 'error' ? AlertCircle : CheckCircle;

  return (
    <div className={`border rounded-xl p-4 mb-6 flex items-start gap-3 shadow-sm ${styles[type]} animate-in fade-in slide-in-from-top-2`}>
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="hover:bg-black/5 dark:hover:bg-white/10 rounded-lg p-1 transition-colors"
        >
          <span className="sr-only">Close</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
};