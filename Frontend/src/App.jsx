import React, { useState } from 'react';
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

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
      />

      <main className="flex-1 overflow-auto">
        <div className="p-8">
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