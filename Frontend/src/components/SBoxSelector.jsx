import React from 'react';

export const SBoxSelector = ({ value, onChange, customSbox, onCustomSboxChange, savedSboxes, onLoadSaved }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
        S-box Type
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-colors appearance-none"
      >
        <option value="aes">AES Standard (Classic Security)</option>
        <option value="k44">K44 Proposed (Enhanced Security)</option>
        <option value="custom">Custom S-box (Advanced)</option>
      </select>
    </div>

    {value === 'custom' && (
      <div className="animate-in fade-in slide-in-from-top-2 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Custom S-box Data
          </label>
          <textarea
            value={customSbox}
            onChange={(e) => onCustomSboxChange(e.target.value)}
            placeholder=" Paste your JSON array here: [0, 1, 2, ..., 255]"
            className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm transition-colors"
            rows={4}
          />
          <p className="text-xs text-gray-500 dark:text-slate-500 mt-1 flex items-center justify-between">
            <span>Format: JSON array of 256 unique 8-bit integers (0-255).</span>
            <span className="font-mono text-[10px] bg-gray-100 dark:bg-slate-800 px-1 py-0.5 rounded">Bijective</span>
          </p>
        </div>

        {savedSboxes && savedSboxes.length > 0 && (
          <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Or Load from Saved Library
            </label>
            <div className="relative">
              <select
                onChange={(e) => onLoadSaved && onLoadSaved(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950/50 text-gray-700 dark:text-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-colors appearance-none"
                defaultValue=""
              >
                <option value="" disabled>-- Select a saved S-box --</option>
                {savedSboxes.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);