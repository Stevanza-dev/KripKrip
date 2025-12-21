import React from 'react';
import { Lock, Unlock, Type, FileText, Info, Home, Sun, Moon, Users, X } from 'lucide-react';
import logo from '../assets/logo-noText.png';

export const Sidebar = ({ activeTab, setActiveTab, isDarkMode, toggleDarkMode, onClose }) => {
  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'sbox-generator', label: 'S-box Generator & Analysis', icon: FileText },
    { id: 'encrypt-text', label: 'Text Encryption', icon: Type },
    { id: 'decrypt-text', label: 'Text Decryption', icon: Type },
    { id: 'encrypt-image', label: 'Image Encryption', icon: Lock },
    { id: 'decrypt-image', label: 'Image Decryption', icon: Unlock },
    { id: 'sbox-manager', label: 'S-box Manager', icon: FileText },
    { id: 'team', label: 'Our Team', icon: Users },
    { id: 'about', label: 'About', icon: Info }
  ];

  return (
    <div className="w-64 md:w-72 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 h-screen flex flex-col transition-colors duration-300">
      <div className="p-6 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between">
        <button
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left"
        >
          <img src={logo} alt="KripKrip Logo" className="w-10 h-10 bg-white rounded-full p-1" />
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">KripKrip</h1>
            <p className="text-[10px] text-gray-500 dark:text-slate-400 font-medium">Encryption Tool</p>
          </div>
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={onClose}
          className="md:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
        >
          <X className="w-5 h-5" />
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
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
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

      <div className="p-4 border-t border-gray-200 dark:border-slate-800 space-y-4">
        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
        >
          <span className="text-sm font-medium flex items-center gap-2">
            {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {isDarkMode ? 'Dark Mode' : 'Light Mode'}
          </span>
          <div className={`w-8 h-4 rounded-full relative transition-colors ${isDarkMode ? 'bg-indigo-600' : 'bg-gray-300'}`}>
            <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform duration-200 ${isDarkMode ? 'left-4.5 translate-x-3.5' : 'left-0.5'}`} />
          </div>
        </button>

        <div className="text-xs text-gray-500 dark:text-slate-500 flex justify-between px-1">
          <span>Backend Status:</span>
          <code className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1.5 py-0.5 rounded font-mono text-[10px]">Online</code>
        </div>
      </div>
    </div>
  );
};