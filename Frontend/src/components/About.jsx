import React from 'react';
import { Info } from 'lucide-react';

export const About = () => (
  <div className="max-w-4xl max-w-7xl mx-auto space-y-8 pb-10">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl shadow-lg">
          <Info className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-slate-400">
            About KripKrip
          </h1>
          <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
            Learn more about the encryption technologies used
          </p>
        </div>
      </div>
    </div>

    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-8 shadow-sm space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">Image & Text Encryption Tool</h2>
        <p className="text-gray-700 dark:text-slate-300 leading-relaxed text-lg">
          KripKrip adalah aplikasi enkripsi citra dan teks berbasis S-box dengan dukungan untuk AES Standard, K44 Proposed, dan Custom S-box.
          Aplikasi ini dirancang untuk memberikan keamanan data visual dan tekstual melalui substitusi nilai piksel dan karakter yang kuat.
        </p>
      </div>

      <div>
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <span className="w-1.5 h-6 bg-teal-500 rounded-full"></span>
          Fitur Utama
        </h3>
        <ul className="grid md:grid-cols-2 gap-4 text-gray-700 dark:text-slate-300">
          {[
            "Enkripsi dan dekripsi gambar (PNG, JPG)",
            "Enkripsi dan dekripsi teks",
            "Support AES Standard, K44 Proposed, dan Custom S-box",
            "Penyimpanan dan manajemen custom S-box",
            "Key-based encryption (XOR + Substitution)",
            "Analisis S-box Real-time"
          ].map((item, idx) => (
            <li key={idx} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-950/50 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-teal-200 dark:hover:border-teal-800 transition-colors">
              <span className="w-2 h-2 rounded-full bg-teal-500 flex-shrink-0"></span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <span className="w-1.5 h-6 bg-blue-500 rounded-full"></span>
          Teknologi
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-50 dark:bg-slate-950/50 rounded-xl p-5 border border-gray-100 dark:border-slate-800 text-center hover:-translate-y-1 transition-transform">
            <p className="font-bold text-gray-900 dark:text-white mb-1">Backend</p>
            <p className="text-xs text-gray-600 dark:text-slate-400">FastAPI + Python</p>
          </div>
          <div className="bg-gray-50 dark:bg-slate-950/50 rounded-xl p-5 border border-gray-100 dark:border-slate-800 text-center hover:-translate-y-1 transition-transform">
            <p className="font-bold text-gray-900 dark:text-white mb-1">Frontend</p>
            <p className="text-xs text-gray-600 dark:text-slate-400">React + Vite + Tailwind</p>
          </div>
          <div className="bg-gray-50 dark:bg-slate-950/50 rounded-xl p-5 border border-gray-100 dark:border-slate-800 text-center hover:-translate-y-1 transition-transform">
            <p className="font-bold text-gray-900 dark:text-white mb-1">Kriptografi</p>
            <p className="text-xs text-gray-600 dark:text-slate-400">Galois Field GF(2^8)</p>
          </div>
          <div className="bg-gray-50 dark:bg-slate-950/50 rounded-xl p-5 border border-gray-100 dark:border-slate-800 text-center hover:-translate-y-1 transition-transform">
            <p className="font-bold text-gray-900 dark:text-white mb-1">S-box Types</p>
            <p className="text-xs text-gray-600 dark:text-slate-400">AES, K44, Custom</p>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <span className="w-1.5 h-6 bg-purple-500 rounded-full"></span>
          API Endpoints
        </h3>
        <div className="bg-gray-900 text-gray-300 rounded-xl p-6 font-mono text-sm overflow-x-auto shadow-inner">
          <div className="grid gap-2">
            {[
              { method: 'POST', path: '/encrypt-image' },
              { method: 'POST', path: '/decrypt-image' },
              { method: 'POST', path: '/encrypt' },
              { method: 'POST', path: '/decrypt' },
              { method: 'GET', path: '/sboxes' },
              { method: 'GET', path: '/sboxes/{name}' },
              { method: 'POST', path: '/sboxes' }
            ].map((api, idx) => (
              <div key={idx} className="flex items-center gap-4 border-b border-gray-800 last:border-0 pb-2 last:pb-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider w-16 text-center ${api.method === 'POST' ? 'bg-green-900/50 text-green-400' : 'bg-blue-900/50 text-blue-400'}`}>
                  {api.method}
                </span>
                <code className="text-gray-100">{api.path}</code>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 dark:border-slate-800 pt-8 text-center text-sm text-gray-500 dark:text-slate-500">
        <p className="font-semibold">KripKrip v1.0 - Image & Text Encryption Tool</p>
        <p className="mt-1">Developed with FastAPI & React</p>
      </div>
    </div>
  </div>
);