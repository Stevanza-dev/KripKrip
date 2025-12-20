# KripKrip Frontend

Frontend aplikasi enkripsi gambar dan teks menggunakan React + Vite + Tailwind CSS.

## 🚀 Quick Start
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

Aplikasi akan berjalan di `http://localhost:3000`

---

## 🎯 Fitur

### 1. Image Encryption/Decryption
- Upload gambar (PNG, JPG, JPEG)
- Enkripsi dengan AES/K44/Custom S-box
- Download hasil enkripsi
- Dekripsi kembali ke gambar original

### 2. Text Encryption/Decryption
- Enkripsi teks menjadi Base64
- Dekripsi ciphertext Base64
- Copy-paste friendly

### 3. S-box Manager
- Simpan custom S-box
- Load saved S-box
- View S-box details
- Generate sample S-box (Identity/Random)

---

## 🔧 Konfigurasi

### Backend Connection
Edit `vite.config.js` untuk mengubah backend URL:
```javascript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',  // ← Ubah ini jika backend di URL lain
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
```

### Environment Variables (Opsional)
Buat file `.env` di root frontend:
```bash
VITE_API_URL=http://localhost:8000
```

Lalu update `src/App.jsx`:
```javascript
const API_BASE = import.meta.env.VITE_API_URL || '/api';
```

---

## 📊 Cara Penggunaan

### Image Encryption
1. Klik "Image Encryption" di sidebar
2. Upload gambar
3. Masukkan encryption key (contoh: `mySecretKey123`)
4. Pilih S-box type (AES/K44/Custom)
5. Klik "Encrypt Image"
6. Download hasil enkripsi

### Custom S-box
Format S-box harus JSON array dengan 256 elemen unik (0-255):

**✅ Valid:**
```json
[0,1,2,3,4,5,...,255]
```

**❌ Invalid:**
```json
[0,1,2,...,254]         // Hanya 255 elemen
[0,0,1,2,...,255]       // Ada duplikat
[256,1,2,...,255]       // Nilai > 255
```

**Tips:** Gunakan tombol **"Generate Identity S-box"** atau **"Generate Random S-box"** untuk testing cepat.

---

## 🐛 Troubleshooting

### Error: "Failed to fetch"
**Penyebab:** Backend tidak berjalan atau CORS issue

**Solusi:**
1. Pastikan backend berjalan di `http://localhost:8000`
2. Check CORS settings di backend:
```bash
   export ALLOWED_ORIGINS="*"
   uvicorn Backend.api:app --reload --port 8000
```

### Error: "Format custom S-box tidak valid"
**Penyebab:** JSON syntax error atau S-box tidak memenuhi syarat

**Solusi:**
- Gunakan tombol "Generate Identity S-box" untuk mendapatkan format yang benar
- Pastikan array memiliki tepat 256 elemen
- Pastikan semua nilai 0-255 dan tidak ada duplikat

### Error: "Encryption failed"
**Penyebab:** 
- Key kosong
- Image terlalu besar
- Custom S-box invalid

**Solusi:**
- Masukkan key minimal 1 karakter
- Resize image jika ukuran > 5MB
- Validasi custom S-box menggunakan S-box Manager

### Image hasil enkripsi rusak
**Penyebab:** Key atau S-box tidak sama saat dekripsi

**Solusi:**
- Gunakan **key yang sama persis** untuk enkripsi dan dekripsi
- Gunakan **S-box yang sama** (AES/K44/Custom dengan data sama)

---

## 🏗️ Struktur Project
```
Frontend/
├── src/
│   ├── App.jsx
│   ├── components/
│   │   ├── Alert.jsx
│   │   ├── SBoxSelector.jsx
│   │   ├── ImageEncryption.jsx
│   │   ├── ImageDecryption.jsx
│   │   ├── TextEncryption.jsx
│   │   ├── TextDecryption.jsx
│   │   ├── SBoxManager.jsx
│   │   ├── About.jsx
│   │   └── Sidebar.jsx
│   ├── services/
│   │   └── api.js
│   ├── utils/
│   │   └── imageUtils.js
│   └── assets/
│       └── logo-notext.png
```

---

## 🎨 Customization

### Mengubah Warna Tema
Edit `src/App.jsx`, cari class `bg-gray-800` dan ganti dengan warna lain:
```jsx
// Dari:
className="bg-gray-800 text-white ..."

// Ke (contoh: biru):
className="bg-blue-600 text-white ..."
```

### Menambah S-box Type Baru
1. Update backend untuk support S-box type baru
2. Edit `SBoxSelector` component di `App.jsx`:
```jsx
<select>
  <option value="aes">AES Standard</option>
  <option value="k44">K44 Proposed</option>
  <option value="new_sbox">New S-box Type</option>  {/* ← Tambah ini */}
  <option value="custom">Custom S-box</option>
</select>
```

---

## 📦 Dependencies

### Production
- `react` ^18.2.0 - UI library
- `react-dom` ^18.2.0 - React DOM renderer
- `lucide-react` ^0.294.0 - Icon library

### Development
- `vite` ^5.0.8 - Build tool
- `@vitejs/plugin-react` ^4.2.1 - React plugin for Vite
- `tailwindcss` ^3.4.19 - CSS framework
- `postcss` ^8.5.6 - CSS processor
- `autoprefixer` ^10.4.23 - PostCSS plugin

---

## 🔒 Security Notes

⚠️ **PENTING:**
- **Jangan gunakan untuk data sensitif** tanpa HTTPS
- Key dikirim dalam plaintext ke backend
- Untuk production, pastikan:
  - Backend menggunakan HTTPS
  - CORS dikonfigurasi dengan domain spesifik (bukan `*`)
  - Implementasi rate limiting di backend
  - Validasi input di client dan server side

---