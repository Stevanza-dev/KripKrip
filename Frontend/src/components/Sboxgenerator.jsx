import React, { useState, useRef, useEffect } from 'react';
import { FileText, Play, BarChart3, Loader2, Download, Save, X, Info, Grid, Moon, Sun } from 'lucide-react';
import { Alert } from './Alert';

export const SBoxGenerator = () => {
  const [customRow0, setCustomRow0] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Data States
  const [customSBoxData, setCustomSBoxData] = useState(null);
  const [benchmarkData, setBenchmarkData] = useState(null);
  const [aesSBoxCache, setAesSBoxCache] = useState(null);
  const [k44SBoxCache, setK44SBoxCache] = useState(null);

  // UI States
  const [activeGridTab, setActiveGridTab] = useState('custom'); // custom, aes, k44
  const [saveName, setSaveName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  const abortControllerRef = useRef(null);
  const API_BASE = '/api';

  useEffect(() => {
    // Initial Load: Benchmark Default + Fetch AES/K44 S-boxes for visualization
    fetchBenchmark();
    fetchDefaultSBoxes();
  }, []);

  const fetchDefaultSBoxes = async () => {
    try {
      const p1 = fetch(`${API_BASE}/sboxes/aes`).then(r => r.json());
      const p2 = fetch(`${API_BASE}/sboxes/k44`).then(r => r.json());
      const [aes, k44] = await Promise.all([p1, p2]);
      setAesSBoxCache(aes.sbox);
      setK44SBoxCache(k44.sbox);
    } catch (e) {
      console.error("Failed to load default s-boxes", e);
    }
  };

  const fetchBenchmark = async (customSbox = null, customName = 'Custom') => {
    try {
      const body = {
        include_custom: !!customSbox,
        custom_sbox: customSbox,
        custom_name: customName
      };

      const res = await fetch(`${API_BASE}/benchmark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        const data = await res.json();
        setBenchmarkData(data);
      }
    } catch (err) {
      console.error('Benchmark error:', err);
    }
  };

  // Parser logic...
  const parseNumberInput = (input) => {
    const str = input.trim().toUpperCase();
    if (str.startsWith('0X')) return parseInt(str, 16);
    if (str.startsWith('0B')) return parseInt(str.slice(2), 2);
    if (/^[0-9A-F]{1,2}$/.test(str)) return parseInt(str, 16);
    if (/^[01]{8}$/.test(str)) return parseInt(str, 2);
    const num = parseInt(str, 10);
    if (!isNaN(num)) return num;
    throw new Error(`Format tidak valid: "${input}". Gunakan: 0x57, 0b10101011, FF, 10101011, atau 87`);
  };

  const handleGenerateCustom = async () => {
    if (!customRow0) {
      setError('Mohon masukkan Row 0 (contoh: 0x63, 255, dll)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    // Don't clear customSBoxData entirely here, just update when ready

    try {
      // Validate Input
      let num;
      try {
        num = parseNumberInput(customRow0);
        if (num < 0 || num > 255) throw new Error('Nilai harus 0-255');
      } catch (e) {
        setError(e.message);
        setLoading(false);
        return;
      }

      // 1. Generate Custom S-box
      const response = await fetch(`${API_BASE}/generate-sbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matrix_type: 'custom', custom_row0: num })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Generate failed');
      }

      const data = await response.json();
      setCustomSBoxData(data);
      setActiveGridTab('custom');

      // 2. Update Benchmark with new Custom S-box
      const hexVal = '0x' + num.toString(16).toUpperCase().padStart(2, '0');
      await fetchBenchmark(data.sbox, `CUSTOM (${hexVal})`);

      setSuccess(`✅ Custom S-box (${hexVal}) berhasil digenerate!`);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToManager = async () => {
    if (!saveName.trim() || !customSBoxData) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/sboxes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: saveName, sbox: customSBoxData.sbox })
      });
      if (!res.ok) throw new Error('Failed to save');
      setSuccess(`✅ S-box "${saveName}" Saved!`);
      setShowSaveDialog(false);
      setSaveName('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const getActiveGridData = () => {
    if (activeGridTab === 'custom') return customSBoxData ? customSBoxData.sbox : null;
    if (activeGridTab === 'aes') return aesSBoxCache;
    if (activeGridTab === 'k44') return k44SBoxCache;
    return null;
  };

  const activeGrid = getActiveGridData();

  return (
    <div className="min-h-screen transition-colors duration-300 font-sans text-gray-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 pb-10">

        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg">
              <FileText className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-slate-400">
                S-box Lab
              </h1>
              <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
                Advanced Cryptographic Analysis & Benchmark Suite
              </p>
            </div>
          </div>
        </div>

        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
        {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

        {/* BENCHMARK TABLE (Always Visible) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
          <div className="p-6 border-b border-gray-100 dark:border-slate-800 bg-gradient-to-r from-gray-50 to-white dark:from-slate-900 dark:to-slate-800/50">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Live Benchmark Comparison
                </h2>
                <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Real-time cryptographic metric evaluation</p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {benchmarkData ? (
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-950/50 text-gray-700 dark:text-slate-300 border-b border-gray-200 dark:border-slate-800">
                    <th className="text-left p-4 font-bold">Metric</th>
                    <th className="text-center p-4 font-bold text-gray-500 dark:text-slate-500 bg-gray-100/50 dark:bg-slate-900/50 w-32 border-l border-gray-100 dark:border-slate-800 border-r">Target</th>
                    {benchmarkData.sboxes.map((sb, idx) => (
                      <th key={idx} className="text-center p-4 font-bold w-40 whitespace-nowrap">{sb.name}</th>
                    ))}
                    <th className="text-center p-4 font-bold bg-yellow-50/50 dark:bg-yellow-900/10 text-yellow-700 dark:text-yellow-500 w-40 border-l border-gray-100 dark:border-slate-800">Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(benchmarkData.sboxes[0].metrics).map((metric, i) => {
                    const winnerName = benchmarkData.winners[metric];
                    const ideal = benchmarkData.ideal_values[metric];
                    const isEven = i % 2 === 0;

                    return (
                      <tr key={metric} className={`border-b border-gray-50 dark:border-slate-800/50 transition-colors 
                          ${isEven ? 'bg-white dark:bg-slate-900' : 'bg-gray-50/30 dark:bg-slate-800/20'} 
                          hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10`}>
                        <td className="p-4 font-medium capitalize text-gray-700 dark:text-slate-300">
                          {metric.replace(/_/g, ' ')}
                        </td>
                        <td className="p-4 text-center text-gray-500 dark:text-slate-500 font-mono text-xs bg-gray-50/30 dark:bg-slate-900/30 border-l border-r border-gray-50 dark:border-slate-800">
                          {ideal}
                        </td>
                        {benchmarkData.sboxes.map((sb, idx) => {
                          const val = sb.metrics[metric];
                          const isWinner = winnerName === sb.name;
                          return (
                            <td key={idx} className={`p-4 text-center border-gray-50 dark:border-slate-800 
                                ${isWinner ? 'font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/20' : 'text-gray-600 dark:text-slate-400'}`}>
                              {typeof val === 'number' ? val.toFixed(5) : val}
                            </td>
                          );
                        })}
                        <td className="p-4 text-center bg-yellow-50/30 dark:bg-yellow-900/5 border-l border-gray-50 dark:border-slate-800">
                          {winnerName === 'tie' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-500">
                              Tie
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-700/50">
                              🏆 {winnerName.replace(/ S-box| STANDARD| PROPOSED/g, '')}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 flex flex-col items-center justify-center text-gray-400 dark:text-slate-500 animate-pulse">
                <Loader2 className="w-8 h-8 mb-4 animate-spin opacity-50" />
                <p className="font-medium">Initializing Analysis Engine...</p>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN: Input Form */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm p-6 transition-colors">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Grid className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Custom Generator
              </h3>

              <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 mb-6 border border-indigo-100 dark:border-indigo-500/20">
                <p className="text-xs font-bold text-indigo-800 dark:text-indigo-300 mb-1 uppercase tracking-wider">Instructions</p>
                <p className="text-xs text-indigo-700 dark:text-indigo-200/80 leading-relaxed">
                  Enter the <strong>Row 0 Seed</strong> for the Affine Matrix (8x8). The system performs recursive left-rotation for rows 1-7 to complete the bijective matrix topology.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
                    Row 0 Seed Value
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={customRow0}
                      onChange={(e) => setCustomRow0(e.target.value)}
                      disabled={loading}
                      placeholder="e.g. 0x63"
                      className="w-full pl-5 pr-4 py-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl font-mono text-gray-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none disabled:opacity-50"
                    />
                  </div>
                  <div className="flex gap-2 mt-3">
                    <span className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-500 bg-gray-100 dark:bg-slate-800 px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Hex</span>
                    <span className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-500 bg-gray-100 dark:bg-slate-800 px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Dec</span>
                    <span className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-500 bg-gray-100 dark:bg-slate-800 px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Bin</span>
                  </div>
                </div>

                <button
                  onClick={handleGenerateCustom}
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white py-3.5 rounded-xl font-semibold shadow-lg shadow-indigo-200 dark:shadow-none hover:shadow-indigo-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Retrieving...
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" /> Generate New S-box
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Visualization Tabs & Grid */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col h-full overflow-hidden transition-colors">
              {/* TABS */}
              <div className="flex border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30">
                <button
                  onClick={() => setActiveGridTab('custom')}
                  disabled={!customSBoxData}
                  className={`flex-1 py-4 text-sm font-medium transition-all relative
                      ${activeGridTab === 'custom'
                      ? 'text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 border-t-2 border-t-indigo-600'
                      : customSBoxData ? 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800' : 'text-gray-400 dark:text-slate-600 cursor-not-allowed'
                    }`}
                >
                  Custom Result
                  {!customSBoxData && <span className="ml-2 text-[10px] bg-gray-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-gray-500 dark:text-slate-500 font-bold uppercase">Empty</span>}
                </button>
                <button
                  onClick={() => setActiveGridTab('aes')}
                  className={`flex-1 py-4 text-sm font-medium transition-colors border-t-2
                      ${activeGridTab === 'aes' ? 'border-t-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900' : 'border-t-transparent text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
                >
                  AES Standard
                </button>
                <button
                  onClick={() => setActiveGridTab('k44')}
                  className={`flex-1 py-4 text-sm font-medium transition-colors border-t-2
                      ${activeGridTab === 'k44' ? 'border-t-emerald-500 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900' : 'border-t-transparent text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
                >
                  K44 Proposed
                </button>
              </div>

              {/* GRID CONTENT */}
              <div className="p-6 flex-1 bg-white dark:bg-slate-900">
                {activeGrid ? (
                  <div className="animate-in fade-in zoom-in duration-300">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h4 className="font-bold text-gray-900 dark:text-white text-lg flex items-center gap-2">
                          {activeGridTab === 'custom' && <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>}
                          {activeGridTab === 'aes' && <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>}
                          {activeGridTab === 'k44' && <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>}
                          {activeGridTab === 'custom' ? 'Custom S-box Matrix' : activeGridTab === 'aes' ? 'AES-128 S-box' : 'K44 S-box Protocol'}
                        </h4>
                        {activeGridTab === 'custom' && customSBoxData && (
                          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-mono uppercase tracking-wide">
                            ID: {customSBoxData.matrix_type} | Bijective: <span className={customSBoxData.is_valid ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{customSBoxData.is_valid ? 'Verified' : 'Failed'}</span>
                          </p>
                        )}
                      </div>

                      {/* Save Button for Custom Only */}
                      {activeGridTab === 'custom' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowSaveDialog(true)}
                            className="text-xs bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-lg font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2 shadow-sm transition-colors"
                          >
                            <Save className="w-3.5 h-3.5" /> Save Output
                          </button>
                        </div>
                      )}
                    </div>

                    {/* THE GRID */}
                    <div className="relative rounded-xl border border-gray-100 dark:border-slate-800/50 p-4 bg-gray-50/50 dark:bg-slate-950/50 overflow-x-auto">
                      <div className="inline-block min-w-full">
                        <div className="font-mono text-[10px] md:text-xs">
                          {/* Header Row */}
                          <div className="flex mb-1">
                            <div className="w-8 shrink-0"></div>
                            {[...Array(16)].map((_, i) => (
                              <div key={i} className="w-8 shrink-0 text-center font-bold text-gray-400 dark:text-slate-500">{i.toString(16).toUpperCase()}</div>
                            ))}
                          </div>
                          {/* Rows */}
                          {[...Array(16)].map((_, row) => (
                            <div key={row} className="flex mb-1">
                              <div className="w-8 shrink-0 text-center font-bold text-gray-400 dark:text-slate-500 flex items-center justify-center">{row.toString(16).toUpperCase()}</div>
                              {[...Array(16)].map((_, col) => {
                                const idx = row * 16 + col;
                                const val = activeGrid[idx];
                                return (
                                  <div key={col}
                                    className={`w-8 h-8 shrink-0 flex items-center justify-center text-center rounded m-[1px] shadow-sm transition-transform hover:scale-110 hover:z-10 cursor-help
                                          ${activeGridTab === 'custom' ? 'bg-white dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800/50 hover:border-indigo-300' :
                                        activeGridTab === 'aes' ? 'bg-white dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 border border-blue-100 dark:border-blue-800/50 hover:border-blue-300' :
                                          'bg-white dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/50 hover:border-emerald-300'}`}
                                    title={`Index: ${idx} (0x${idx.toString(16).toUpperCase()})\nValue: ${val} (0x${val.toString(16).toUpperCase()})`}
                                  >
                                    {val.toString(16).padStart(2, '0').toUpperCase()}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-slate-600 p-12 text-center">
                    <div className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-full mb-4">
                      <Grid className="w-8 h-8 opacity-50" />
                    </div>
                    <p className="font-medium text-lg text-gray-500 dark:text-slate-500">Visualization Empty</p>
                    <p className="text-sm mt-1">Select a tab above to inspect S-box structure.</p>
                    {activeGridTab === 'custom' && <p className="text-xs mt-3 text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">Pro Tip: Generate a custom S-box first</p>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Save Dialog */}
        {showSaveDialog && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Save Custom S-box</h3>
              <input
                autoFocus
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Enter a unique name..."
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl mb-4 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowSaveDialog(false)} className="px-4 py-2 text-gray-600 dark:text-slate-400 font-medium hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors">Cancel</button>
                <button onClick={handleSaveToManager} className="px-5 py-2 bg-indigo-600 dark:bg-indigo-500 text-white font-medium hover:bg-indigo-700 dark:hover:bg-indigo-600 rounded-lg shadow-lg shadow-indigo-200 dark:shadow-none transition-all">Save Asset</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};