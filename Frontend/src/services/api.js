// ============================================================================
// API SERVICE
// ============================================================================
const API_BASE = '/api';

export const api = {
  encryptImage: async (imageMetaData, key, sboxType = 'aes', sboxName = null, customSbox = null) => {
    const response = await fetch(`${API_BASE}/encrypt-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_meta: imageMetaData,
        key,
        sbox_type: sboxType,
        sbox_name: sboxName,
        custom_sbox: customSbox
      })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Encryption failed');
    }
    return response.json();
  },

  decryptImage: async (imageMetaData, key, sboxType = 'aes', sboxName = null, customSbox = null) => {
    const response = await fetch(`${API_BASE}/decrypt-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_meta: imageMetaData,
        key,
        sbox_type: sboxType,
        sbox_name: sboxName,
        custom_sbox: customSbox
      })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Decryption failed');
    }
    return response.json();
  },

  encryptText: async (plaintext, key, sboxType = 'aes', sboxName = null, customSbox = null) => {
    const response = await fetch(`${API_BASE}/encrypt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plaintext,
        key,
        sbox_type: sboxType,
        sbox_name: sboxName,
        custom_sbox: customSbox
      })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Text encryption failed');
    }
    return response.json();
  },

  decryptText: async (cipherBase64, key, sboxType = 'aes', sboxName = null, customSbox = null) => {
    const response = await fetch(`${API_BASE}/decrypt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cipher_base64: cipherBase64,
        key,
        sbox_type: sboxType,
        sbox_name: sboxName,
        custom_sbox: customSbox
      })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Text decryption failed');
    }
    return response.json();
  },

  listSboxes: async () => {
    const response = await fetch(`${API_BASE}/sboxes`);
    return response.json();
  },

  getSbox: async (name) => {
    const response = await fetch(`${API_BASE}/sboxes/${name}`);
    if (!response.ok) {
      throw new Error('S-box not found');
    }
    return response.json();
  },

  saveSbox: async (name, sbox) => {
    const response = await fetch(`${API_BASE}/sboxes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, sbox })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to save S-box');
    }
    return response.json();
  },

  deleteSbox: async (name) => {
    const response = await fetch(`${API_BASE}/sboxes/${name}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete S-box');
    }
  },

  getStandardSBoxes: async () => {
    const response = await fetch(`${API_BASE}/standard-sboxes`);
    if (!response.ok) {
      throw new Error('Failed to load standard S-boxes');
    }
    return response.json();
  },

  compareMultiSBox: async (customSbox, customName = "Custom S-box") => {
    const response = await fetch(`${API_BASE}/compare-multi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        custom_sbox: customSbox,
        custom_name: customName
      })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Comparison failed');
    }
    return response.json();
  }
};