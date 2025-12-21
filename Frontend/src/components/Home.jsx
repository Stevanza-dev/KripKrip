import React from 'react';
import { Lock, Unlock, Type, FileText, ArrowRight, BarChart3 } from 'lucide-react';

export const Home = ({ setActiveTab }) => {
  const features = [
    {
      id: 'sbox-generator',
      icon: BarChart3,
      title: 'S-box Generator & Analysis',
      description: 'Generate dan analisis S-box dengan 10 metrik kriptografi',
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800'
    },
    {
      id: 'encrypt-image',
      icon: Lock,
      title: 'Image Encryption',
      description: 'Enkripsi gambar Anda dengan aman menggunakan S-box',
      color: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800'
    },
    {
      id: 'decrypt-image',
      icon: Unlock,
      title: 'Image Decryption',
      description: 'Dekripsi gambar yang telah dienkripsi',
      color: 'bg-green-50 text-green-600 border-green-200 dark:bg-green-900/40 dark:text-green-300 dark:border-green-800'
    },
    {
      id: 'encrypt-text',
      icon: Type,
      title: 'Text Encryption',
      description: 'Enkripsi teks dengan algoritma kriptografi',
      color: 'bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800'
    },
    {
      id: 'decrypt-text',
      icon: Type,
      title: 'Text Decryption',
      description: 'Dekripsi teks yang telah dienkripsi',
      color: 'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800'
    },
    {
      id: 'sbox-manager',
      icon: FileText,
      title: 'S-box Manager',
      description: 'Kelola dan simpan custom S-box Anda',
      color: 'bg-pink-50 text-pink-600 border-pink-200 dark:bg-pink-900/40 dark:text-pink-300 dark:border-pink-800'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto dark:text-slate-100">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
          Selamat Datang di <span className="text-indigo-600 dark:text-indigo-400">KripKrip</span>
        </h1>
        <p className="text-xl text-gray-600 dark:text-slate-300 mb-2">
          Aplikasi Enkripsi Citra dan Teks Berbasis S-box
        </p>
        <p className="text-gray-500 dark:text-slate-500">
          Amankan data Anda dengan AES Standard, K44 Proposed, atau Custom S-box
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <button
              key={feature.id}
              onClick={() => setActiveTab(feature.id)}
              className="bg-white dark:bg-slate-900 rounded-xl border-2 border-gray-200 dark:border-slate-800 p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 text-left group"
            >
              <div className={`w-12 h-12 rounded-lg ${feature.color} flex items-center justify-center mb-4 border-2`}>
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-slate-400 mb-3">
                {feature.description}
              </p>
              <div className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                Mulai sekarang
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-900 dark:to-slate-800 rounded-lg p-6 border border-gray-200 dark:border-slate-800">
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">3+</div>
          <div className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Tipe S-box</div>
          <div className="text-xs text-gray-600 dark:text-slate-500">AES, K44, Custom + Saved</div>
        </div>

        <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-900 dark:to-slate-800 rounded-lg p-6 border border-gray-200 dark:border-slate-800">
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">256</div>
          <div className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Bit Encryption</div>
          <div className="text-xs text-gray-600 dark:text-slate-500">Galois Field GF(2^8)</div>
        </div>

        <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-900 dark:to-slate-800 rounded-lg p-6 border border-gray-200 dark:border-slate-800">
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">10</div>
          <div className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Cryptographic Metrics</div>
          <div className="text-xs text-gray-600 dark:text-slate-500">NL, SAC, BIC, LAP, DAP, DU, AD, TO, CI</div>
        </div>
      </div>

      {/* Quick Start */}
      <div className="mt-12 bg-white dark:bg-slate-900 rounded-xl border-2 border-gray-200 dark:border-slate-800 p-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Quick Start</h2>
        <div className="space-y-3 text-gray-700 dark:text-slate-300">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-full flex items-center justify-center text-sm font-semibold dark:text-white">1</span>
            <p>Pilih jenis operasi (enkripsi/dekripsi) dari menu di samping</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-full flex items-center justify-center text-sm font-semibold dark:text-white">2</span>
            <p>Upload gambar atau input teks yang ingin Anda proses</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-full flex items-center justify-center text-sm font-semibold dark:text-white">3</span>
            <p>Masukkan encryption key dan pilih tipe S-box</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-full flex items-center justify-center text-sm font-semibold dark:text-white">4</span>
            <p>Klik tombol Encrypt/Decrypt dan download hasilnya!</p>
          </div>
        </div>
      </div>
    </div>
  );
};