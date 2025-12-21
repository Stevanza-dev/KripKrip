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
    <div className="max-w-4xl max-w-7xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl shadow-lg">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-slate-400">
              S-box Manager
            </h1>
            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
              Kelola dan simpan koleksi Custom S-box Anda
            </p>
          </div>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Save New S-box */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Save className="w-5 h-5 text-pink-500" />
            Save New S-box
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                S-box Name
              </label>
              <input
                type="text"
                value={newSboxName}
                onChange={(e) => setNewSboxName(e.target.value)}
                placeholder="e.g., my_custom_sbox"
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-pink-500 outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                S-box Data (JSON Array)
              </label>
              <textarea
                value={newSboxData}
                onChange={(e) => setNewSboxData(e.target.value)}
                placeholder="[0,1,2,...,255]"
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-pink-500 outline-none font-mono text-sm transition-colors"
                rows={6}
              />
            </div>

            <button
              onClick={handleSaveSbox}
              disabled={loading}
              className="w-full bg-gray-900 dark:bg-pink-600 text-white py-3 rounded-lg font-medium hover:bg-gray-800 dark:hover:bg-pink-700 disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-lg dark:shadow-pink-500/20"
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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <List className="w-5 h-5 text-indigo-500" />
            Saved S-boxes
          </h2>

          {savedSboxes.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-slate-500 bg-gray-50 dark:bg-slate-950/50 rounded-xl border border-dashed border-gray-200 dark:border-slate-800">
              <p>No saved S-boxes</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {savedSboxes.map((name) => (
                <li key={name} className="flex items-center gap-2 group">
                  <button
                    onClick={() => handleViewSbox(name)}
                    className={`flex-1 text-left px-4 py-3 border rounded-xl transition-all ${selectedSbox?.name === name
                      ? 'bg-pink-50 border-pink-200 text-pink-700 dark:bg-pink-900/20 dark:border-pink-800 dark:text-pink-300'
                      : 'border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-gray-700 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600'
                      }`}
                  >
                    <span className="text-sm font-medium">{name}</span>
                  </button>
                  <button
                    onClick={() => handleDeleteSbox(name)}
                    className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 border border-transparent hover:border-red-100 dark:hover:border-red-900/30 rounded-xl transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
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
        <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
            Details: <span className="text-pink-600 dark:text-pink-400">{selectedSbox.name}</span>
          </h2>

          <div className="bg-gray-50 dark:bg-slate-950 rounded-xl p-4 overflow-x-auto border border-gray-100 dark:border-slate-800">
            <pre className="text-xs font-mono whitespace-pre-wrap break-all text-gray-700 dark:text-slate-300 leading-relaxed">
              {JSON.stringify(selectedSbox.sbox, null, 2)}
            </pre>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-lg">
              <span className="font-medium text-gray-500 dark:text-slate-400 block mb-1">Length</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{selectedSbox.sbox.length}</span>
            </div>
            <div className="p-3 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-lg">
              <span className="font-medium text-gray-500 dark:text-slate-400 block mb-1">Unique values</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{new Set(selectedSbox.sbox).size}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};