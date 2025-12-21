import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Home } from './components/Home';
import { SBoxGenerator } from './components/Sboxgenerator';
import { TextEncryption } from './components/TextEncryption';
import { TextDecryption } from './components/TextDecryption';
import { ImageEncryption } from './components/ImageEncryption';
import { ImageDecryption } from './components/ImageDecryption';
import { SBoxManager } from './components/SBoxManager';
import { About } from './components/About';
import { TeamMembers } from './components/TeamMembers';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300 overflow-hidden">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden backdrop-blur-sm"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar - Responsive */}
      <div className={`fixed inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            closeSidebar();
          }}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          onClose={closeSidebar}
        />
      </div>

      <main className="flex-1 flex flex-col h-full w-full relative overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300"
            >
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-lg text-gray-900 dark:text-white">KripKrip</span>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-4 md:p-8 w-full">
          {activeTab === 'home' && <Home setActiveTab={setActiveTab} />}
          {activeTab === 'sbox-generator' && <SBoxGenerator />}
          {activeTab === 'encrypt-text' && <TextEncryption />}
          {activeTab === 'decrypt-text' && <TextDecryption />}
          {activeTab === 'encrypt-image' && <ImageEncryption />}
          {activeTab === 'decrypt-image' && <ImageDecryption />}
          {activeTab === 'sbox-manager' && <SBoxManager />}
          {activeTab === 'team' && <TeamMembers />}
          {activeTab === 'about' && <About />}
        </div>
      </main>
    </div>
  );
}