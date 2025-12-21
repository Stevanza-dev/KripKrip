import React, { useState, useEffect } from 'react';
import { FileText, Save, List, Loader2, Trash2 } from 'lucide-react';
import { Alert } from './Alert';
import { api } from '../services/api';

export const SBoxManager = () => {
  const [savedSboxes, setSavedSboxes] = useState([]);
  const [selectedSbox, setSelectedSbox] = useState(null);
  const [newSboxName, setNewSboxName] = useState('');
  const [newSboxData, setNewSboxData] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    loadSboxes();
  }, []);

  const loadSboxes = async () => {
    try {
      const data = await api.listSboxes();
      setSavedSboxes(data.sboxes || []);
    } catch (err) {
      setError('Failed to load S-boxes');
    }
  };

  const handleViewSbox = async (name) => {
    try {
      const data = await api.getSbox(name);
      setSelectedSbox(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSbox = async () => {
    if (!newSboxName || !newSboxData) {
      setError('Masukkan nama dan data S-box');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const sboxArray = JSON.parse(newSboxData);
      if (!Array.isArray(sboxArray) || sboxArray.length !== 256) {
        throw new Error('S-box harus array 256 elemen');
      }

      await api.saveSbox(newSboxName, sboxArray);
      setSuccess(`S-box "${newSboxName}" berhasil disimpan!`);
      setNewSboxName('');
      setNewSboxData('');
      loadSboxes();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSbox = async (name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await api.deleteSbox(name);
      setSuccess(`S-box "${name}" deleted successfully`);
      if (selectedSbox && selectedSbox.name === name) {
        setSelectedSbox(null);
      }
      loadSboxes();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <FileText className="w-8 h-8 text-gray-700" />
        <h1 className="text-3xl font-bold text-gray-900">S-box Manager</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Save New S-box */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Save className="w-5 h-5" />
            Save New S-box
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                S-box Name
              </label>
              <input
                type="text"
                value={newSboxName}
                onChange={(e) => setNewSboxName(e.target.value)}
                placeholder="e.g., my_custom_sbox"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                S-box Data (JSON Array)
              </label>
              <textarea
                value={newSboxData}
                onChange={(e) => setNewSboxData(e.target.value)}
                placeholder="[0,1,2,...,255]"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent font-mono text-sm"
                rows={6}
              />
            </div>

            <button
              onClick={handleSaveSbox}
              disabled={loading}
              className="w-full bg-gray-800 text-white py-2 rounded-lg font-medium hover:bg-gray-900 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save S-box
                </>
              )}
            </button>
          </div>
        </div>

        {/* Saved S-boxes List */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <List className="w-5 h-5" />
            Saved S-boxes
          </h2>

          {savedSboxes.length === 0 ? (
            <p className="text-sm text-gray-500">No saved S-boxes</p>
          ) : (
            <ul className="space-y-2">
              {savedSboxes.map((name) => (
                <li key={name} className="flex items-center gap-2">
                  <button
                    onClick={() => handleViewSbox(name)}
                    className="flex-1 text-left px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-700">{name}</span>
                  </button>
                  <button
                    onClick={() => handleDeleteSbox(name)}
                    className="p-2 text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg transition-colors"
                    title="Delete S-box"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Selected S-box Details */}
      {selectedSbox && (
        <div className="mt-6 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4">
            S-box Details: {selectedSbox.name}
          </h2>

          <div className="bg-gray-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-xs font-mono whitespace-pre-wrap break-all">
              {JSON.stringify(selectedSbox.sbox, null, 2)}
            </pre>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Length:</span> {selectedSbox.sbox.length}
            </div>
            <div>
              <span className="font-medium">Unique values:</span> {new Set(selectedSbox.sbox).size}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};