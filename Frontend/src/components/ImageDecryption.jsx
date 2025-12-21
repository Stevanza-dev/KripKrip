import React, { useState, useEffect } from 'react';
import { Unlock, Upload, Download, Loader2 } from 'lucide-react';
import { Alert } from './Alert';
import { SBoxSelector } from './SBoxSelector';
import { api } from '../services/api';
import { imageToBase64Payload, base64ToImageUrl } from '../utils/imageUtils';

export const ImageDecryption = () => {
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [key, setKey] = useState('');
  const [sboxType, setSboxType] = useState('aes');
  const [customSbox, setCustomSbox] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [decryptedImage, setDecryptedImage] = useState(null);
  const [savedSboxes, setSavedSboxes] = useState([]);

  useEffect(() => {
    api.listSboxes().then(data => setSavedSboxes(data.sboxes || [])).catch(() => { });
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
      setError(null);
      setDecryptedImage(null);
    }
  };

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
    if (!imageFile || !key) {
      setError('Pilih encrypted image dan masukkan key terlebih dahulu');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const imageMeta = await imageToBase64Payload(imageFile);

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

      const result = await api.decryptImage(imageMeta, key, sboxType, null, customSboxArray);

      const decryptedUrl = base64ToImageUrl(result.image_meta);
      setDecryptedImage(decryptedUrl);
      setSuccess('Dekripsi berhasil!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = () => {
    if (!decryptedImage) return;
    const link = document.createElement('a');
    link.href = decryptedImage;
    link.download = 'decrypted_image.png';
    link.click();
  };

  return (
    <div className="max-w-4xl max-w-7xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg">
            <Unlock className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-slate-400">
              Image Decryption
            </h1>
            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
              Decrypt your encrypted images reliably
            </p>
          </div>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Upload Encrypted Image
          </label>
          <div className="border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl p-8 text-center hover:border-green-500 dark:hover:border-green-500 transition-colors bg-gray-50 dark:bg-slate-950/50">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="encrypted-image-upload"
            />
            <label htmlFor="encrypted-image-upload" className="cursor-pointer flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mb-4 text-green-500 dark:text-green-400">
                <Upload className="w-8 h-8" />
              </div>
              <p className="text-base font-semibold text-gray-900 dark:text-white">Click or Drop to upload</p>
            </label>
          </div>
        </div>

        {imagePreview && (
          <div className="animate-in fade-in zoom-in-95 duration-200">
            <p className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Encrypted Image Source:</p>
            <div className="p-2 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-950/50 inline-block">
              <img src={imagePreview} alt="Encrypted" className="max-w-md max-h-64 rounded-lg object-contain" />
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Decryption Key
          </label>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter decryption key..."
            className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-colors"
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
          disabled={loading || !imageFile || !key}
          className="w-full bg-green-600 dark:bg-green-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-700 dark:hover:bg-green-600 disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-all shadow-lg shadow-green-200 dark:shadow-none flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Decrypting...
            </>
          ) : (
            <>
              <Unlock className="w-6 h-6" />
              Decrypt Image
            </>
          )}
        </button>

        {decryptedImage && (
          <div className="mt-8 pt-8 border-t border-gray-100 dark:border-slate-800 animate-in fade-in slide-in-from-bottom-4">
            <p className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Unlock className="w-4 h-4 text-emerald-500" />
              Decrypted Result
            </p>
            <div className="flex flex-col gap-4 items-start">
              <div className="p-2 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-950/50">
                <img src={decryptedImage} alt="Decrypted" className="max-w-md max-h-96 rounded-lg object-contain" />
              </div>
              <button
                onClick={downloadImage}
                className="px-6 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors flex items-center gap-2 font-medium shadow-lg"
              >
                <Download className="w-4 h-4" />
                Download Result
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};