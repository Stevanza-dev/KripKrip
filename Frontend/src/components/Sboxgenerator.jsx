import React, { useState, useRef } from 'react';
import { FileText, Play, BarChart3, Loader2, Download, Save, X, Info } from 'lucide-react';
import { Alert } from './Alert';

export const SBoxGenerator = () => {
  const [matrixType, setMatrixType] = useState('aes');
  const [customRow0, setCustomRow0] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  const [generatedSBox, setGeneratedSBox] = useState(null);
  const [sboxMetrics, setSboxMetrics] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSBox, setCompareSBox] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);
  
  const [saveName, setSaveName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  const abortControllerRef = useRef(null);

  const API_BASE = 'http://localhost:8000';

  // Parser untuk berbagai format input (sama seperti terminal)
  const parseNumberInput = (input) => {
    const str = input.trim().toUpperCase();
    
    // Hex dengan 0x prefix
    if (str.startsWith('0X')) {
      return parseInt(str, 16);
    }
    
    // Binary dengan 0b prefix
    if (str.startsWith('0B')) {
      return parseInt(str.slice(2), 2);
    }
    
    // Hex tanpa prefix (cek jika valid hex)
    if (/^[0-9A-F]{1,2}$/.test(str)) {
      return parseInt(str, 16);
    }
    
    // Binary tanpa prefix (8 bit)
    if (/^[01]{8}$/.test(str)) {
      return parseInt(str, 2);
    }
    
    // Decimal
    const num = parseInt(str, 10);
    if (!isNaN(num)) {
      return num;
    }
    
    throw new Error(`Format tidak valid: "${input}". Gunakan: 0x57, 0b10101011, FF, 10101011, atau 87`);
  };

  const handleGenerateSBox = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    abortControllerRef.current = new AbortController();

    try {
      let requestBody = { matrix_type: matrixType };

      if (matrixType === 'custom') {
        if (!customRow0) {
          setError('Masukkan Row 0 untuk custom matrix');
          setLoading(false);
          return;
        }

        try {
          // Parse dengan multi-format parser
          const num = parseNumberInput(customRow0);
          
          if (num < 0 || num > 255) {
            throw new Error('Nilai harus 0-255');
          }
          
          requestBody.custom_row0 = num;
          
          // Show parsed value untuk konfirmasi
          const hexVal = '0x' + num.toString(16).toUpperCase().padStart(2, '0');
          const binVal = '0b' + num.toString(2).padStart(8, '0');
          console.log(`Parsed: ${num} (${hexVal}, ${binVal})`);
          
        } catch (parseError) {
          setError(parseError.message);
          setLoading(false);
          return;
        }
      }

      const response = await fetch(`${API_BASE}/generate-sbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Generate gagal');
      }

      const data = await response.json();
      setGeneratedSBox(data);
      
      // Show parsed value in success message
      let parsedInfo = '';
      if (matrixType === 'custom' && customRow0) {
        const num = parseNumberInput(customRow0);
        const hexVal = '0x' + num.toString(16).toUpperCase().padStart(2, '0');
        const binVal = '0b' + num.toString(2).padStart(8, '0');
        parsedInfo = ` | Input: ${num} (${hexVal}, ${binVal})`;
      }
      
      setSuccess(`✅ S-box berhasil di-generate!${parsedInfo} | Status: ${data.is_valid ? 'VALID ✓' : 'INVALID ✗'}`);
      
      await analyzeSBox(data.sbox);
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('⚠️ Operasi dibatalkan');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const analyzeSBox = async (sbox) => {
    try {
      const response = await fetch(`${API_BASE}/analyze-sbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sbox }),
        signal: abortControllerRef.current?.signal
      });

      if (!response.ok) throw new Error('Analysis gagal');

      const data = await response.json();
      setSboxMetrics(data);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Analisis error:', err);
      }
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
      setError('Operasi dibatalkan');
    }
  };

  const handleCompare = async () => {
    if (!generatedSBox || !compareSBox) {
      setError('Butuh 2 S-box untuk perbandingan');
      return;
    }

    setLoading(true);
    setError(null);
    
    abortControllerRef.current = new AbortController();
    
    try {
      const response = await fetch(`${API_BASE}/compare-sbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sbox1: generatedSBox.sbox,
          sbox2: compareSBox.sbox,
          name1: `${generatedSBox.matrix_type.toUpperCase()} S-box`,
          name2: `${compareSBox.matrix_type.toUpperCase()} S-box`
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) throw new Error('Comparison gagal');

      const data = await response.json();
      setComparisonResult(data);
      setSuccess('✅ Perbandingan selesai!');
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('⚠️ Comparison dibatalkan');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const generateCompareOption = async (type) => {
    try {
      const response = await fetch(`${API_BASE}/generate-sbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matrix_type: type })
      });
      const data = await response.json();
      setCompareSBox(data);
    } catch (err) {
      setError('Gagal generate S-box untuk comparison');
    }
  };

  const downloadSBox = (sbox, name) => {
    const blob = new Blob([JSON.stringify(sbox, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}_sbox.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCSV = (metrics, name) => {
    let csv = 'Metric,Value,Ideal Value\n';
    
    Object.keys(metrics.metrics).forEach(key => {
      const value = metrics.metrics[key];
      const ideal = metrics.ideal_values[key] || '-';
      const displayValue = typeof value === 'number' ? value.toFixed(5) : value;
      csv += `${key},${displayValue},${ideal}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}_metrics.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToManager = async () => {
    if (!saveName.trim()) {
      setError('Masukkan nama S-box');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/sboxes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saveName,
          sbox: generatedSBox.sbox
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Save gagal');
      }

      setSuccess(`✅ S-box "${saveName}" berhasil disimpan ke Manager!`);
      setShowSaveDialog(false);
      setSaveName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <FileText className="w-8 h-8 text-gray-700" />
        <h1 className="text-3xl font-bold text-gray-900">S-box Generator & Analysis</h1>
      </div>

      <p className="text-gray-600 mb-6">
        Generate dan analisis S-box dengan 10 metrik kriptografi (NL, SAC, BIC-NL, BIC-SAC, LAP, DAP, DU, AD, TO, CI)
      </p>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Generate S-box Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Generate S-box</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Matrix Type
            </label>
            <select
              value={matrixType}
              onChange={(e) => setMatrixType(e.target.value)}
              disabled={loading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
            >
              <option value="aes">AES Standard Matrix</option>
              <option value="k44">K44 Proposed Matrix (Paper)</option>
              <option value="custom">Custom Matrix</option>
            </select>
          </div>

          {matrixType === 'custom' && (
            <div className="bg-gray-50 p-4 rounded-lg border-l-4 border-blue-500">
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                Input Row 0 (auto-generate sisanya dengan left-rotation)
                <Info className="w-4 h-4 text-blue-500" />
              </label>
              <input
                type="text"
                value={customRow0}
                onChange={(e) => setCustomRow0(e.target.value)}
                disabled={loading}
                placeholder="0x57 atau 0b10101011 atau FF atau 10101011 atau 87"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
              <div className="mt-3 bg-white p-3 rounded border border-gray-200">
                <p className="text-xs font-semibold text-gray-700 mb-2">Format yang didukung:</p>
                <div className="space-y-1 text-xs text-gray-600 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="w-20 font-semibold text-gray-700">Hex:</span>
                    <span className="text-blue-600">0x57, 0xFF</span>
                    <span className="text-gray-400">atau</span>
                    <span className="text-blue-600">FF, 57</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-20 font-semibold text-gray-700">Binary:</span>
                    <span className="text-green-600">0b10101011</span>
                    <span className="text-gray-400">atau</span>
                    <span className="text-green-600">10101011</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-20 font-semibold text-gray-700">Decimal:</span>
                    <span className="text-purple-600">87, 255</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2 italic">
                  💡 7 row lainnya akan di-generate otomatis dengan left-rotate dari Row 0
                </p>
              </div>
            </div>
          )}

          {/* Button Group dengan Cancel */}
          <div className="flex gap-3">
            <button
              onClick={handleGenerateSBox}
              disabled={loading}
              className="flex-1 bg-gray-800 text-white py-3 rounded-lg font-medium hover:bg-gray-900 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating & Analyzing...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Generate S-box
                </>
              )}
            </button>

            {loading && (
              <button
                onClick={handleCancel}
                className="px-6 bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 flex items-center justify-center gap-2 transition-colors"
              >
                <X className="w-5 h-5" />
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Generated S-box Display - 16x16 GRID */}
      {generatedSBox && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Generated S-box</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setShowSaveDialog(true)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                Save to Manager
              </button>
              <button
                onClick={() => downloadSBox(generatedSBox.sbox, generatedSBox.matrix_type)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm text-gray-600">Matrix Type</p>
              <p className="font-semibold text-lg">{generatedSBox.matrix_type.toUpperCase()}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm text-gray-600">Status</p>
              <p className={`font-semibold text-lg ${generatedSBox.is_valid ? 'text-green-600' : 'text-red-600'}`}>
                {generatedSBox.is_valid ? '✅ Valid' : '❌ Invalid'}
              </p>
            </div>
          </div>

          {/* 16x16 S-BOX GRID */}
          <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
            <div className="font-mono text-xs">
              {/* Header Row (0-F) */}
              <div className="flex mb-2">
                <div className="w-10"></div>
                {[...Array(16)].map((_, i) => (
                  <div key={i} className="w-10 text-center text-gray-500 font-bold">
                    {i.toString(16).toUpperCase()}
                  </div>
                ))}
              </div>
              
              {/* S-box Rows */}
              {[...Array(16)].map((_, row) => (
                <div key={row} className="flex mb-1">
                  {/* Row Label */}
                  <div className="w-10 text-gray-500 font-bold flex items-center justify-center">
                    {row.toString(16).toUpperCase()}
                  </div>
                  
                  {/* Row Values */}
                  {[...Array(16)].map((_, col) => {
                    const idx = row * 16 + col;
                    const val = generatedSBox.sbox[idx];
                    return (
                      <div
                        key={col}
                        className="w-10 text-center text-green-400 bg-gray-800 rounded hover:bg-gray-700 transition-colors py-1 cursor-help"
                        title={`Index: ${idx}, Hex: 0x${val.toString(16).padStart(2, '0').toUpperCase()}, Dec: ${val}`}
                      >
                        {val.toString(16).padStart(2, '0').toUpperCase()}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-500">
            <p><strong>Matrix:</strong> [{generatedSBox.matrix.map(v => '0x' + v.toString(16).toUpperCase()).join(', ')}]</p>
          </div>
        </div>
      )}

      {/* Metrics Analysis */}
      {sboxMetrics && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">10 Metrics Analysis</h2>
            <button
              onClick={() => downloadCSV(sboxMetrics, generatedSBox.matrix_type)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(sboxMetrics.metrics).map(([key, value]) => {
              const ideal = sboxMetrics.ideal_values[key];
              const displayValue = typeof value === 'number' ? value.toFixed(5) : value;
              
              return (
                <div key={key} className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-sm font-medium text-gray-700 capitalize">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium">
                      Ideal: {ideal}
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{displayValue}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Comparison Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-xl font-semibold mb-4">Compare S-boxes</h2>
        
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => setCompareMode(!compareMode)}
              disabled={loading}
              className={`px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                compareMode 
                  ? 'bg-gray-200 text-gray-800 hover:bg-gray-300' 
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {compareMode ? 'Cancel Compare' : 'Start Comparison'}
            </button>
            
            {compareMode && generatedSBox && (
              <>
                <select
                  onChange={(e) => {
                    const type = e.target.value;
                    if (type) generateCompareOption(type);
                  }}
                  disabled={loading}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  defaultValue=""
                >
                  <option value="">Select S-box to compare</option>
                  <option value="aes">AES Standard</option>
                  <option value="k44">K44 Proposed</option>
                </select>
                
                {compareSBox && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleCompare}
                      disabled={loading}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-purple-300 flex items-center gap-2 transition-colors"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Comparing...
                        </>
                      ) : (
                        <>
                          <BarChart3 className="w-4 h-4" />
                          Compare Now
                        </>
                      )}
                    </button>

                    {loading && (
                      <button
                        onClick={handleCancel}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 transition-colors"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {comparisonResult && (
            <div className="mt-6 border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Comparison Results</h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-100 border-b-2 border-gray-300">
                      <th className="text-left p-3 font-semibold">Metric</th>
                      <th className="text-center p-3 font-semibold">{comparisonResult.sbox1_name}</th>
                      <th className="text-center p-3 font-semibold">{comparisonResult.sbox2_name}</th>
                      <th className="text-center p-3 font-semibold">Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(comparisonResult.sbox1_metrics).map(metric => {
                      const val1 = comparisonResult.sbox1_metrics[metric];
                      const val2 = comparisonResult.sbox2_metrics[metric];
                      const winner = comparisonResult.winner[metric];
                      
                      return (
                        <tr key={metric} className="border-b hover:bg-gray-50 transition-colors">
                          <td className="p-3 font-medium capitalize">{metric.replace(/_/g, ' ')}</td>
                          <td className="p-3 text-center">
                            {typeof val1 === 'number' ? val1.toFixed(5) : val1}
                          </td>
                          <td className="p-3 text-center">
                            {typeof val2 === 'number' ? val2.toFixed(5) : val2}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              winner === comparisonResult.sbox1_name
                                ? 'bg-green-100 text-green-800'
                                : winner === comparisonResult.sbox2_name
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {winner === 'tie' ? '🤝 Tie' : `🏆 ${winner.split(' ')[0]}`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Save to Manager Dialog */}
      {showSaveDialog && generatedSBox && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Save S-box to Manager</h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                S-box Name
              </label>
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder={`${generatedSBox.matrix_type}_sbox`}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-1">
                Nama ini akan digunakan untuk load S-box di encryption/decryption
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setSaveName('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveToManager}
                disabled={loading || !saveName.trim()}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};