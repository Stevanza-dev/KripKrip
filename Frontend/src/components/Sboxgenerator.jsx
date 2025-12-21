import React, { useState, useEffect, useRef } from 'react';
import {
  FileBox, Play, BarChart2, Loader2, Download, Save,
  ChevronRight, CheckCircle2, AlertCircle, Info, X
} from 'lucide-react';
import { Alert } from './Alert';
import { api } from '../services/api';

export const SBoxGenerator = () => {
  const [standardSBoxes, setStandardSBoxes] = useState(null);
  const [customRow0, setCustomRow0] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [generatedSBox, setGeneratedSBox] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);

  const [showGenerator, setShowGenerator] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  useEffect(() => {
    loadStandards();
  }, []);

  const loadStandards = async () => {
    setLoading(true);
    try {
      const data = await api.getStandardSBoxes();
      setStandardSBoxes(data);
    } catch (err) {
      setError('Gagal memuat Standard S-boxes. Pastikan backend berjalan.');
    } finally {
      setLoading(false);
    }
  };

  const parseNumberInput = (input) => {
    const str = input.trim().toUpperCase();
    if (!str) throw new Error("Input kosong");
    if (str.startsWith('0X')) return parseInt(str, 16);
    if (str.startsWith('0B')) return parseInt(str.slice(2), 2);
    if (/^[0-9A-F]{1,2}$/.test(str)) return parseInt(str, 16);
    if (/^[01]{8}$/.test(str)) return parseInt(str, 2);
    const num = parseInt(str, 10);
    if (!isNaN(num)) return num;
    throw new Error("Format tidak valid");
  };

  const handleGenerateAndCompare = async () => {
    if (!customRow0) {
      setError('Masukkan Row 0 untuk custom matrix');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setComparisonResult(null);

    try {
      let num;
      try {
        num = parseNumberInput(customRow0);
        if (num < 0 || num > 255) throw new Error('Nilai harus 0-255');
      } catch (err) {
        throw new Error(err.message);
      }

      // Generate
      const genResponse = await fetch('/api/generate-sbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matrix_type: 'custom',
          custom_row0: num
        })
      });

      if (!genResponse.ok) throw new Error('Generate gagal');
      const sboxData = await genResponse.json();
      setGeneratedSBox(sboxData);

      // Compare
      const compData = await api.compareMultiSBox(sboxData.sbox, "Custom Generated");
      setComparisonResult(compData);
      setSuccess('Custom S-box di-generate dan dibandingkan!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompareStandardOnly = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    setComparisonResult(null);
    setGeneratedSBox(null); // Clear previous custom sbox

    try {
      const compData = await api.compareMultiSBox(null);
      setComparisonResult(compData);
      setSuccess('Perbandingan Standar (AES vs K44) berhasil!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToManager = async () => {
    if (!saveName.trim()) {
      setError('Masukkan nama S-box');
      return;
    }
    setLoading(true);
    try {
      await api.saveSbox(saveName, generatedSBox.sbox);
      setSuccess(`S-box "${saveName}" disimpan!`);
      setShowSaveDialog(false);
      setSaveName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  // --- VISUAL COMPONENTS ---

  const SBoxGrid = ({ sbox, title, color = "green" }) => {
    if (!sbox) return null;
    return (
      <div className="bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
        <div className={`px-4 py-3 border-b border-gray-100 flex items-center justify-between ${title === 'AES Standard' ? 'bg-blue-50/50' :
          title === 'K44 Proposed' ? 'bg-purple-50/50' : 'bg-emerald-50/50'
          }`}>
          <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
            <FileBox className="w-4 h-4 opacity-70" />
            {title}
          </h3>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100">
            Grid View
          </span>
        </div>
        <div className="p-4 bg-gray-900/95 overflow-x-auto">
          <div
            className="grid gap-px w-fit mx-auto"
            style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}
          >
            {sbox.map((val, idx) => (
              <div
                key={idx}
                className={`
                      w-5 h-5 flex items-center justify-center text-[9px] font-mono cursor-help transition-colors
                      ${color === 'green' ? 'text-emerald-400 hover:bg-emerald-900' :
                    color === 'blue' ? 'text-blue-400 hover:bg-blue-900' : 'text-purple-400 hover:bg-purple-900'}
                    `}
                title={`Index: ${idx} (${idx.toString(16)})\nValue: ${val} (${val.toString(16)})`}
              >
                {val.toString(16).padStart(2, '0').toUpperCase()}
              </div>
            ))}
          </div>
        </div>
      </div >
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <div className="p-2 bg-gray-900 rounded-lg text-white">
              <BarChart2 className="w-6 h-6" />
            </div>
            S-Box Lab
          </h1>
          <p className="text-gray-500 mt-2 text-lg">
            Advanced cryptographic analysis & generation suite
          </p>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-blue-600 bg-blue-50 px-4 py-2 rounded-full text-sm font-medium animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing...
          </div>
        )}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Main Content Area */}
      {!standardSBoxes && loading ? (
        <div className="h-64 flex flex-col items-center justify-center text-gray-400">
          <Loader2 className="w-12 h-12 animate-spin mb-4 text-gray-300" />
          <p>Initializing Cryptographic Engine...</p>
        </div>
      ) : standardSBoxes && (
        <div className="space-y-8">

          {/* 1. Standards Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SBoxGrid sbox={standardSBoxes.aes.sbox} title="AES Standard" color="blue" />
            <SBoxGrid sbox={standardSBoxes.k44.sbox} title="K44 Proposed" color="purple" />
          </div>

          {/* 2. Generator Toggle */}
          {!showGenerator ? (
            <div
              onClick={() => setShowGenerator(true)}
              className="group cursor-pointer bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-8 text-center hover:scale-[1.01] transition-all shadow-xl hover:shadow-2xl border border-gray-700 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mb-4 group-hover:bg-white/20 transition-colors">
                  <Play className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Create Custom S-Box</h2>
                <p className="text-gray-400 max-w-lg mx-auto">
                  Generate a new S-box using a custom matrix seed (row 0) and instantly compare its cryptographic strength against AES and K44.
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCompareStandardOnly();
                  }}
                  className="mt-6 px-6 py-2 bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-600 border border-gray-600"
                >
                  Compare Standards Only (AES vs K44)
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-xl ring-1 ring-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Play className="w-5 h-5 text-blue-600" />
                  Custom Generator
                </h2>
                <button
                  onClick={() => setShowGenerator(false)}
                  className="text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1"
                >
                  Close <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-4 items-start">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Row 0 Seed Value
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={customRow0}
                      onChange={(e) => setCustomRow0(e.target.value)}
                      className="w-full pl-4 pr-32 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono text-lg"
                      placeholder="e.g. 0x57"
                    />
                    <button
                      onClick={handleGenerateAndCompare}
                      disabled={loading}
                      className="absolute right-2 top-2 bottom-2 bg-black text-white px-4 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
                    >
                      Generate
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    Accepts Hex (0xFF), Binary (0b10..), or Decimal (255)
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 3. Results Section */}
          {comparisonResult && (
            <div className="space-y-6">

              {/* Custom Grid Showcase - Only if generated */}
              {generatedSBox && (
                <div className="flex justify-center">
                  <div className="w-full max-w-md">
                    <SBoxGrid sbox={generatedSBox.sbox} title="Custom S-Box" color="green" />
                    <div className="mt-4 flex justify-center gap-3">
                      <button
                        onClick={() => setShowSaveDialog(true)}
                        className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" /> Save
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Comparison Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                  <h3 className="font-bold text-gray-900">Cryptographic Analysis Report</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider text-left">
                        <th className="px-6 py-3 font-semibold">Metric</th>
                        {comparisonResult.sboxes.map(s => (
                          <th key={s.name} className="px-6 py-3 font-semibold text-center">{s.name}</th>
                        ))}
                        <th className="px-6 py-3 font-semibold text-center bg-blue-50/50 text-blue-600">Winner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {Object.keys(comparisonResult.sboxes[0].metrics).map((metric) => {
                        const winner = comparisonResult.winners[metric];
                        return (
                          <tr key={metric} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-700 capitalize">
                              {metric.replace(/_/g, ' ')}
                              <div className="text-[10px] text-gray-400 font-normal">
                                Ideal: {comparisonResult.ideal_values[metric]}
                              </div>
                            </td>
                            {comparisonResult.sboxes.map(s => {
                              const isWinner = winner === s.name;
                              return (
                                <td key={s.name} className={`px - 6 py - 4 text - center ${isWinner ? 'bg-emerald-50/30 font-semibold text-emerald-700' : 'text-gray-600'} `}>
                                  {typeof s.metrics[metric] === 'number' ? s.metrics[metric].toFixed(5) : s.metrics[metric]}
                                </td>
                              )
                            })}
                            <td className="px-6 py-4 text-center bg-blue-50/30 font-bold text-blue-700">
                              {winner === 'tie' ? (
                                <span className="inline-flex items-center gap-1 text-gray-500 font-medium">Tie</span>
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  {winner === 'K44 Proposed' ? <CheckCircle2 className="w-3 h-3" /> : null}
                                  {winner}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Save Dialog Modal */}
      {showSaveDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold mb-4">Save Configuration</h3>
            <input
              type="text"
              autoFocus
              className="w-full px-4 py-3 rounded-xl border border-gray-200 mb-4 focus:ring-2 focus:ring-black focus:border-transparent outline-none"
              placeholder="Enter S-box name..."
              value={saveName}
              onChange={e => setSaveName(e.target.value)}
            />
            <div className="flex gap-2">
              <button onClick={() => setShowSaveDialog(false)} className="flex-1 py-3 bg-gray-100 font-medium rounded-xl hover:bg-gray-200">Cancel</button>
              <button onClick={handleSaveToManager} className="flex-1 py-3 bg-black text-white font-medium rounded-xl hover:bg-gray-800">Save</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};