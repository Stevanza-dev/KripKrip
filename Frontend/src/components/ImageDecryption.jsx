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
    api.listSboxes().then(data => setSavedSboxes(data.sboxes || [])).catch(() => {});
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
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Unlock className="w-8 h-8 text-gray-700" />
        <h1 className="text-3xl font-bold text-gray-900">Image Decryption</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Encrypted Image
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="encrypted-image-upload"
            />
            <label htmlFor="encrypted-image-upload" className="cursor-pointer">
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600">Click to upload</p>
            </label>
          </div>
        </div>

        {imagePreview && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Encrypted Image:</p>
            <img src={imagePreview} alt="Encrypted" className="max-w-md rounded-lg border" />
          </div>
        )}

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
          disabled={loading || !imageFile || !key}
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
              Decrypt Image
            </>
          )}
        </button>

        {decryptedImage && (
          <div className="border-t pt-6">
            <p className="text-sm font-medium text-gray-700 mb-2">Decrypted Result:</p>
            <img src={decryptedImage} alt="Decrypted" className="max-w-md rounded-lg border mb-4" />
            <button
              onClick={downloadImage}
              className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
        )}
      </div>
    </div>
  );
};