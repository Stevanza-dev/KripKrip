import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

export const Alert = ({ type = 'error', message, onClose }) => {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  };

  const Icon = type === 'error' ? AlertCircle : CheckCircle;

  return (
    <div className={`border rounded-lg p-4 mb-4 flex items-start gap-3 ${styles[type]}`}>
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm">{message}</p>
      </div>
      {onClose && (
        <button onClick={onClose} className="hover:opacity-70">×</button>
      )}
    </div>
  );
};