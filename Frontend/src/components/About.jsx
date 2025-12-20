import React from 'react';
import { Info } from 'lucide-react';

export const About = () => (
  <div className="max-w-4xl">
    <div className="flex items-center gap-3 mb-6">
      <Info className="w-8 h-8 text-gray-700" />
      <h1 className="text-3xl font-bold text-gray-900">About KripKrip</h1>
    </div>

    <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Image & Text Encryption Tool</h2>
        <p className="text-gray-700">
          KripKrip adalah aplikasi enkripsi citra dan teks berbasis S-box dengan dukungan untuk AES Standard, K44 Proposed, dan Custom S-box.
        </p>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-3">Fitur:</h3>
        <ul className="space-y-2 text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-gray-400 mt-1">•</span>
            <span>Enkripsi dan dekripsi gambar (PNG, JPG)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-gray-400 mt-1">•</span>
            <span>Enkripsi dan dekripsi teks</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-gray-400 mt-1">•</span>
            <span>Support AES Standard, K44 Proposed, dan Custom S-box</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-gray-400 mt-1">•</span>
            <span>Penyimpanan dan manajemen custom S-box</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-gray-400 mt-1">•</span>
            <span>Key-based encryption (XOR + Substitution)</span>
          </li>
        </ul>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-3">Teknologi:</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-900">Backend</p>
            <p className="text-sm text-gray-600 mt-1">FastAPI + Python</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-900">Frontend</p>
            <p className="text-sm text-gray-600 mt-1">React + Vite + Tailwind CSS</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-900">Kriptografi</p>
            <p className="text-sm text-gray-600 mt-1">Galois Field GF(2^8)</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-900">S-box Types</p>
            <p className="text-sm text-gray-600 mt-1">AES, K44, Custom</p>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-3">API Endpoints:</h3>
        <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm font-mono">
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">POST</span>
            <code>/encrypt-image</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">POST</span>
            <code>/decrypt-image</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">POST</span>
            <code>/encrypt</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">POST</span>
            <code>/decrypt</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-semibold">GET</span>
            <code>/sboxes</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-semibold">GET</span>
            <code>/sboxes/{"{name}"}</code>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">POST</span>
            <code>/sboxes</code>
          </div>
        </div>
      </div>

      <div className="border-t pt-6 text-center text-sm text-gray-500">
        <p>KripKrip v1.0 - Image & Text Encryption Tool</p>
        <p className="mt-1">Developed with FastAPI & React</p>
      </div>
    </div>
  </div>
);