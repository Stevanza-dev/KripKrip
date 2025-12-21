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

export default function App() {
  const [activeTab, setActiveTab] = useState('home');

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {activeTab === 'home' && <Home setActiveTab={setActiveTab} />}
          {activeTab === 'sbox-generator' && <SBoxGenerator />}      
          {activeTab === 'encrypt-text' && <TextEncryption />}
          {activeTab === 'decrypt-text' && <TextDecryption />}    
          {activeTab === 'encrypt-image' && <ImageEncryption />}
          {activeTab === 'decrypt-image' && <ImageDecryption />}
          {activeTab === 'sbox-manager' && <SBoxManager />}
          {activeTab === 'about' && <About />}
        </div>
      </main>
    </div>
  );
}