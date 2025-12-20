import React from 'react';

export const SBoxSelector = ({ value, onChange, customSbox, onCustomSboxChange, savedSboxes, onLoadSaved }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        S-box Type
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <option value="aes">AES Standard</option>
        <option value="k44">K44 Proposed</option>
        <option value="custom">Custom S-box</option>
      </select>
    </div>

    {value === 'custom' && (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Custom S-box (256 integers, 0-255, bijective)
          </label>
          <textarea
            value={customSbox}
            onChange={(e) => onCustomSboxChange(e.target.value)}
            placeholder="[0,1,2,...,255]"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            rows={4}
          />
          <p className="text-xs text-gray-500 mt-1">
            Format: JSON array dengan 256 nilai unik (0-255)
          </p>
        </div>

        {savedSboxes && savedSboxes.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Load Saved S-box
            </label>
            <div className="flex gap-2">
              <select
                onChange={(e) => onLoadSaved && onLoadSaved(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                defaultValue=""
              >
                <option value="">-- Select saved S-box --</option>
                {savedSboxes.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </>
    )}
  </div>
);