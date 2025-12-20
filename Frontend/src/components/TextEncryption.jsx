import React, { useState, useEffect } from 'react';
import { Type, Lock, Download, Loader2 } from 'lucide-react';
import { Alert } from './Alert';
import { SBoxSelector } from './SBoxSelector';
import { api } from '../services/api';

export const TextEncryption = () => {
  const [plaintext, setPlaintext] = useState('');
  const [key, setKey] = useState('');
  const [sboxType, setSboxType] = useState('aes');
  const [customSbox, setCustomSbox] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [ciphertext, setCiphertext] = useState('');
  const [savedSboxes, setSavedSboxes] = useState([]);

  useEffect(() => {
    api.listSboxes().then(data => setSavedSboxes(data.sboxes || [])).catch(() => {});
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

  const handleEncrypt = async () => {
    if (!plaintext || !key) {
      setError('Masukkan plaintext dan key terlebih dahulu');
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

      const result = await api.encryptText(plaintext, key, sboxType, null, customSboxArray);
      setCiphertext(result.cipher_base64);
      setSuccess('Enkripsi teks berhasil!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(ciphertext);
    setSuccess('Ciphertext copied to clipboard!');
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Type className="w-8 h-8 text-gray-700" />
        <h1 className="text-3xl font-bold text-gray-900">Text Encryption</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Plaintext
          </label>
          <textarea
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            placeholder="Enter text to encrypt"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Encryption Key
          </label>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter encryption key"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
          />
        </div>

        <SBoxSelector
          value={sboxType}
          onChange={setSboxType}
          customSbox={customSbox}
          onCustomSboxChange={setCustomSbox}
          savedSboxes={savedSboxes}
          onLoadSaved={handleLoadSaved}
        />

        <button
          onClick={handleEncrypt}
          disabled={loading || !plaintext || !key}
          className="w-full bg-gray-800 text-white py-3 rounded-lg font-medium hover:bg-gray-900 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Encrypting...
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              Encrypt Text
            </>
          )}
        </button>

        {ciphertext && (
          <div className="border-t pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Ciphertext (Base64):</p>
              <button
                onClick={copyToClipboard}
                className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
              >
                <Download className="w-4 h-4" />
                Copy
              </button>
            </div>
            <textarea
              value={ciphertext}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
              rows={4}
            />
          </div>
        )}
      </div>
    </div>
  );
};