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
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Unlock className="w-8 h-8 text-gray-700" />
        <h1 className="text-3xl font-bold text-gray-900">Text Decryption</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ciphertext (Base64)
          </label>
          <textarea
            value={ciphertext}
            onChange={(e) => setCiphertext(e.target.value)}
            placeholder="Paste ciphertext in Base64 format"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent font-mono text-sm"
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Decryption Key
          </label>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter decryption key"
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
          onClick={handleDecrypt}
          disabled={loading || !ciphertext || !key}
          className="w-full bg-gray-800 text-white py-3 rounded-lg font-medium hover:bg-gray-900 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Decrypting...
            </>
          ) : (
            <>
              <Unlock className="w-5 h-5" />
              Decrypt Text
            </>
          )}
        </button>

        {plaintext && (
          <div className="border-t pt-6">
            <p className="text-sm font-medium text-gray-700 mb-2">Plaintext:</p>
            <textarea
              value={plaintext}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
              rows={4}
            />
          </div>
        )}
      </div>
    </div>
  );
};