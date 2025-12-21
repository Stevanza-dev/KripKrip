import React, { useState, useRef, useEffect } from 'react';
import { FileText, Play, BarChart3, Loader2, Download, Save, X, Info, Grid } from 'lucide-react';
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
    <div className="max-w-7xl mx-auto space-y-8 pb-10">
      <div className="flex items-center gap-3">
        <FileText className="w-8 h-8 text-gray-700" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900">S-box Generator & Analysis</h1>
          <p className="text-gray-500">Benchmark dan analisis performa kriptografi S-box.</p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* BENCHMARK TABLE (Always Visible) */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Live Benchmark Comparison
          </h2>
          <p className="text-sm text-gray-500 mt-1">Membandingkan metrik kriptografi antara Standard, Proposed, dan Custom S-box.</p>
        </div>

        <div className="p-0 overflow-x-auto">
          {benchmarkData ? (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-700">
                  <th className="text-left p-4 font-bold border-b">Metric</th>
                  <th className="text-center p-4 font-bold border-b text-gray-500 bg-gray-100/50 w-32">Target</th>
                  {benchmarkData.sboxes.map((sb, idx) => (
                    <th key={idx} className="text-center p-4 font-bold border-b w-40">{sb.name}</th>
                  ))}
                  <th className="text-center p-4 font-bold border-b bg-yellow-50/50 text-yellow-800 w-40">Winner</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(benchmarkData.sboxes[0].metrics).map((metric, i) => {
                  const winnerName = benchmarkData.winners[metric];
                  const ideal = benchmarkData.ideal_values[metric];

                  return (
                    <tr key={metric} className={`border-b border-gray-50 hover:bg-blue-50/30 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                      <td className="p-4 font-medium capitalize text-gray-700">{metric.replace(/_/g, ' ')}</td>
                      <td className="p-4 text-center text-gray-500 font-mono text-xs bg-gray-50/30">{ideal}</td>
                      {benchmarkData.sboxes.map((sb, idx) => {
                        const val = sb.metrics[metric];
                        const isWinner = winnerName === sb.name;
                        return (
                          <td key={idx} className={`p-4 text-center ${isWinner ? 'font-bold text-green-700 bg-green-50/50' : 'text-gray-600'}`}>
                            {typeof val === 'number' ? val.toFixed(5) : val}
                          </td>
                        );
                      })}
                      <td className="p-4 text-center bg-yellow-50/30">
                        {winnerName === 'tie' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            Tie
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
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
            <div className="p-10 flex justify-center text-gray-400">Loading benchmark data...</div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Input Form */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Grid className="w-5 h-5 text-indigo-600" />
              Create Custom S-box
            </h3>

            <div className="bg-indigo-50 rounded-lg p-4 mb-5 border border-indigo-100">
              <p className="text-sm text-indigo-800 mb-2 font-medium">Instruksi:</p>
              <p className="text-xs text-indigo-700 leading-relaxed">
                Masukkan nilai <strong>Row 0</strong> untuk Affine Matrix (8x8). Sistem akan otomatis melakukan left-rotation untuk row 1-7.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Input Row 0 Value
                </label>
                <input
                  type="text"
                  value={customRow0}
                  onChange={(e) => setCustomRow0(e.target.value)}
                  disabled={loading}
                  placeholder="e.g., 0x63, 255, 0b1010..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg font-mono text-gray-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                />
                <div className="flex gap-2 mt-2">
                  <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded">Hex (0x)</span>
                  <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded">Dec (0-255)</span>
                  <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded">Bin (0b)</span>
                </div>
              </div>

              <button
                onClick={handleGenerateCustom}
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-indigo-500/30 transition-all flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:shadow-none"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Retrieving...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" /> Generate & Compare
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Visualization Tabs & Grid */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-full">
            {/* TABS */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveGridTab('custom')}
                disabled={!customSBoxData}
                className={`flex-1 py-4 text-sm font-medium transition-colors border-b-2 flex items-center justify-center gap-2
                  ${activeGridTab === 'custom'
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50'
                    : customSBoxData ? 'border-transparent text-gray-600 hover:bg-gray-50' : 'border-transparent text-gray-400 cursor-not-allowed'
                  }`}
              >
                Custom Result
                {!customSBoxData && <span className="text-[10px] bg-gray-100 px-1.5 rounded text-gray-500">(Not Created)</span>}
              </button>
              <button
                onClick={() => setActiveGridTab('aes')}
                className={`flex-1 py-4 text-sm font-medium transition-colors border-b-2
                  ${activeGridTab === 'aes' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-600 hover:bg-gray-50'}`}
              >
                AES Standard
              </button>
              <button
                onClick={() => setActiveGridTab('k44')}
                className={`flex-1 py-4 text-sm font-medium transition-colors border-b-2
                  ${activeGridTab === 'k44' ? 'border-green-600 text-green-600 bg-green-50/50' : 'border-transparent text-gray-600 hover:bg-gray-50'}`}
              >
                K44 Proposed
              </button>
            </div>

            {/* GRID CONTENT */}
            <div className="p-6 flex-1 bg-gray-50/50">
              {activeGrid ? (
                <div className="animate-in fade-in zoom-in duration-300">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h4 className="font-bold text-gray-800 text-lg">
                        {activeGridTab === 'custom' ? 'Custom S-box' : activeGridTab === 'aes' ? 'AES S-box' : 'K44 S-box'}
                      </h4>
                      {activeGridTab === 'custom' && customSBoxData && (
                        <p className="text-xs text-gray-500 mt-1 font-mono">
                          Matrix Type: CUSTOM | Valid: {customSBoxData.is_valid ? 'True' : 'False'}
                        </p>
                      )}
                    </div>

                    {/* Save Button for Custom Only */}
                    {activeGridTab === 'custom' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowSaveDialog(true)}
                          className="text-xs bg-white border border-gray-300 px-3 py-1.5 rounded-md font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-1 shadow-sm"
                        >
                          <Save className="w-3 h-3" /> Save
                        </button>
                      </div>
                    )}
                  </div>

                  {/* THE GRID */}
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 overflow-x-auto">
                    <div className="inline-block min-w-full">
                      <div className="font-mono text-[10px] md:text-xs">
                        {/* Header Row */}
                        <div className="flex mb-1">
                          <div className="w-8 shrink-0"></div>
                          {[...Array(16)].map((_, i) => (
                            <div key={i} className="w-8 shrink-0 text-center font-bold text-gray-400">{i.toString(16).toUpperCase()}</div>
                          ))}
                        </div>
                        {/* Rows */}
                        {[...Array(16)].map((_, row) => (
                          <div key={row} className="flex mb-1">
                            <div className="w-8 shrink-0 text-center font-bold text-gray-400 flex items-center justify-center">{row.toString(16).toUpperCase()}</div>
                            {[...Array(16)].map((_, col) => {
                              const idx = row * 16 + col;
                              const val = activeGrid[idx];
                              return (
                                <div key={col}
                                  className={`w-8 h-7 shrink-0 flex items-center justify-center text-center rounded m-[1px]
                                      ${activeGridTab === 'custom' ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' :
                                      activeGridTab === 'aes' ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' :
                                        'bg-green-50 text-green-700 hover:bg-green-100'}`}
                                  title={`0x${val.toString(16).toUpperCase()}`}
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
                <div className="h-full flex flex-col items-center justify-center text-gray-400 p-10">
                  <Grid className="w-12 h-12 mb-3 opacity-20" />
                  <p>Select a tab to view S-box values.</p>
                  {activeGridTab === 'custom' && <p className="text-sm mt-2">Generate a custom S-box first.</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold mb-4">Save Custom S-box</h3>
            <input
              autoFocus
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Enter S-box name..."
              className="w-full px-4 py-2 border rounded-lg mb-4 focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowSaveDialog(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSaveToManager} className="px-4 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg shadow">Save S-box</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};