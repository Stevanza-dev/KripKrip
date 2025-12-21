import React from 'react';
import { Lock, Unlock, Type, FileText, Info, Home } from 'lucide-react';
import logo from '../assets/logo-notext.png';

export const Sidebar = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'sbox-generator', label: 'S-box Generator & Analysis', icon: FileText },
    { id: 'encrypt-text', label: 'Text Encryption', icon: Type },
    { id: 'decrypt-text', label: 'Text Decryption', icon: Type },
    { id: 'encrypt-image', label: 'Image Encryption', icon: Lock },
    { id: 'decrypt-image', label: 'Image Decryption', icon: Unlock },
    { id: 'sbox-manager', label: 'S-box Manager', icon: FileText },
    { id: 'about', label: 'About', icon: Info }
  ];

  return (
    <div className="w-100 bg-white border-r border-gray-200 h-screen flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity w-full text-left"
        >
          <img src={logo} alt="KripKrip Logo" className="w-20 h-20" />
          <div>
            <h1 className="text-xl font-bold text-gray-900">KripKrip</h1>
            <p className="text-xs text-gray-500 mt-1">Encryption Tool</p>
          </div>
        </button>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <li key={tab.id}>
                <button
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-200 text-xs text-gray-500">
        <p>Backend: <code className="bg-gray-100 px-1 rounded">localhost:8000</code></p>
      </div>
    </div>
  );
};