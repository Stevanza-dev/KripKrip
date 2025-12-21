import React, { useState, useEffect } from 'react';
import { Unlock, Loader2 } from 'lucide-react';
import { Alert } from './Alert';
import { SBoxSelector } from './SBoxSelector';
import { api } from '../services/api';

export const TextDecryption = () => {
  const [ciphertext, setCiphertext] = useState('');
  const [key, setKey] = useState('');
  const [sboxType, setSboxType] = useState('aes');
  const [customSbox, setCustomSbox] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [plaintext, setPlaintext] = useState('');
  const [savedSboxes, setSavedSboxes] = useState([]);

  useEffect(() => {
    api.listSboxes().then(data => setSavedSboxes(data.sboxes || [])).catch(() => { });
  }, []);

  const handleLoadSaved = async (name) => {
    if (!name) return;
    try {
      const data = await api.getSbox(name);
      setCustomSbox(JSON.stringify(data.sbox));
      setSuccess(`Loaded S-box: ${name}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDecrypt = async () => {
    if (!ciphertext || !key) {
      setError('Masukkan ciphertext dan key terlebih dahulu');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      let customSboxArray = null;
      if (sboxType === 'custom') {
        try {
          customSboxArray = JSON.parse(customSbox);
          if (!Array.isArray(customSboxArray) || customSboxArray.length !== 256) {
            throw new Error('S-box harus array 256 elemen');
          }
        } catch (e) {
          setError('Format custom S-box tidak valid: ' + e.message);
          setLoading(false);
          return;
        }
      }

      const result = await api.decryptText(ciphertext, key, sboxType, null, customSboxArray);
      setPlaintext(result.cipher_base64); // backend returns 'cipher_base64' field for plaintext
      setSuccess('Dekripsi teks berhasil!');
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
          <div className="p-3 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl shadow-lg">
            <Unlock className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-slate-400">
              Text Decryption
            </h1>
            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
              Decrypt your encrypted messages securely
            </p>
          </div>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Ciphertext (Base64)
          </label>
          <textarea
            value={ciphertext}
            onChange={(e) => setCiphertext(e.target.value)}
            placeholder="Paste ciphertext in Base64 format..."
            className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-orange-500 outline-none font-mono text-sm transition-colors"
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Decryption Key
          </label>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter decryption key..."
            className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-colors"
          />
        </div>

        <div className="p-4 bg-gray-50 dark:bg-slate-950/50 rounded-xl border border-gray-100 dark:border-slate-800">
          <SBoxSelector
            value={sboxType}
            onChange={setSboxType}
            customSbox={customSbox}
            onCustomSboxChange={setCustomSbox}
            savedSboxes={savedSboxes}
            onLoadSaved={handleLoadSaved}
          />
        </div>

        <button
          onClick={handleDecrypt}
          disabled={loading || !ciphertext || !key}
          className="w-full bg-orange-600 dark:bg-orange-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-orange-700 dark:hover:bg-orange-600 disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-all shadow-lg shadow-orange-200 dark:shadow-none flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Decrypting...
            </>
          ) : (
            <>
              <Unlock className="w-6 h-6" />
              Decrypt Text
            </>
          )}
        </button>

        {plaintext && (
          <div className="mt-8 pt-8 border-t border-gray-100 dark:border-slate-800 animate-in fade-in slide-in-from-bottom-4">
            <p className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Unlock className="w-4 h-4 text-emerald-500" />
              Plaintext Result
            </p>
            <textarea
              value={plaintext}
              readOnly
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-slate-400 rounded-xl focus:outline-none cursor-text select-all"
              rows={4}
            />
          </div>
        )}
      </div>
    </div>
  );
};