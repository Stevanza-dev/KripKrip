# KripKrip Backend — README 📚

Ringkasan singkat
-----------------
KripKrip menyediakan utilitas analisis S-box dan API untuk menyimpan S-box kustom serta melakukan enkripsi/dekripsi teks dan gambar menggunakan S-box yang dipilih (AES, K44, atau custom).

## ⚡ Quickstart
1. Install dependencies:

```bash
pip install -r Backend/requirements.txt
```

2. Jalankan server (FastAPI + Uvicorn):

```bash
uvicorn Backend.api:app --reload --port 8000
```

3. Buka dokumentasi interaktif OpenAPI di:

```
http://localhost:8000/docs
```

---

## 🔌 Endpoints (ringkas)
Semua endpoint tersedia di `Backend/api.py` (FastAPI). Berikut ringkasan yang sering digunakan:

- POST /sboxes
  - Body: `{ "name": "mybox", "sbox": [256 integers] }`
  - Validasi: panjang 256; setiap nilai 0..255; nilai harus unik (bijektif)
  - Response: 201 dan path file jika succes

- GET /sboxes
  - Response: `{ "sboxes": ["mybox", ...] }`

- GET /sboxes/{name}
  - Response: `{ "name":"mybox", "sbox":[...] }`

- POST /encrypt
  - Body: `{ "plaintext": "...", "key": "...", "sbox_type":"aes|k44|custom", "sbox_name": "...", "custom_sbox": [...] }`
  - Response: `{ "cipher_base64": "..." }`

- POST /decrypt
  - Body: `{ "cipher_base64": "...", "key": "...", ...sbox options... }`
  - Response: `{ "cipher_base64": "..." }` (plaintext or base64 if binary)

- POST /encrypt-image
  - Body: `{ "image_meta": { "width": int, "height": int, "mode": "RGB|RGBA|L", "data_b64": "..." }, "key": "...", ...sbox options... }`
  - Response: `{ "image_meta": { ... } }` where `data_b64` becomes cipher bytes base64

- POST /decrypt-image
  - Body: same as encrypt-image
  - Response: `{ "image_meta": { ... } }` with decrypted bytes base64

---

## 📌 Contoh penggunaan (curl)
Simpan S-box:

```bash
curl -X POST http://localhost:8000/sboxes \
  -H "Content-Type: application/json" \
  -d '{"name":"mybox","sbox":[0,1,2,3, ... 255]}'
```

Enkripsi teks (AES S-box default):

```bash
curl -X POST http://localhost:8000/encrypt \
  -H "Content-Type: application/json" \
  -d '{"plaintext":"hello","key":"mykey123"}'
```

Enkripsi gambar (contoh payload pembuatannya dengan Python + Pillow):

```py
from PIL import Image
import base64
img = Image.open('in.png').convert('RGB')
w,h = img.size
raw = img.tobytes()
meta = { 'width':w, 'height':h, 'mode':'RGB', 'data_b64': base64.b64encode(raw).decode() }
# kirim meta dalam body POST /encrypt-image bersama key
```

---

## 🗄️ Penyimpanan S-box
- S-box disimpan sebagai JSON di: `Backend/custom_sboxes/`.
- Validasi memastikan S-box panjang 256, nilai 0..255, dan semua nilai unik.

---

## ⚙️ Konfigurasi & Deployment
- CORS: gunakan env var `ALLOWED_ORIGINS` (comma-separated). Default `*`.
- Mode production: jalankan `uvicorn Backend.api:app --workers 4 --port 8000`
- Tambahkan otentikasi (API key / token) untuk endpoint penulisan (`POST /sboxes`) jika diperlukan.

---

## ✅ Testing
- Tests: `tests/test_api.py` (memeriksa penyimpanan S-box dan round-trip encrypt-image → decrypt-image)

```bash
pip install pytest
pytest -q
```

---

## 🚀 Frontend — Persiapan & Petunjuk Integrasi
Bagian ini merinci apa yang diperlukan oleh frontend agar dapat berinteraksi mulus dengan backend KripKrip.

### Ringkasan singkat
- Gunakan OpenAPI di `/docs` (http://localhost:8000/docs) untuk menghasilkan client atau dokumentasi otomatis.
- Pastikan `ALLOWED_ORIGINS` pada server mengizinkan origin frontend Anda (CORS).
- Ikuti format `image_meta` untuk operasi gambar: `{width, height, mode, data_b64}`.

### Format image payload
- `width`: lebar gambar (int)
- `height`: tinggi gambar (int)
- `mode`: salah satu dari `RGB`, `RGBA`, atau `L` (grayscale)
- `data_b64`: Base64 dari raw pixel bytes (urutan kanal sesuai `mode`).

Contoh alur pembuatan `data_b64` di browser (menggunakan Canvas API):

```js
// Ambil Image object (misal <img>) dan draw ke canvas, lalu ambil ImageData
const canvas = document.createElement('canvas');
canvas.width = img.width; canvas.height = img.height;
const ctx = canvas.getContext('2d');
ctx.drawImage(img, 0, 0);
const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
const raw = imageData.data; // Uint8ClampedArray (R,G,B,A...)

// Jika backend expects RGB (no alpha), strip alpha channel
const rgb = new Uint8Array((raw.length / 4) * 3);
for (let i = 0, j = 0; i < raw.length; i += 4, j += 3) {
  rgb[j]   = raw[i];     // R
  rgb[j+1] = raw[i+1];   // G
  rgb[j+2] = raw[i+2];   // B
}

// Convert to base64
function uint8ToBase64(u8) {
  let CHUNK_SZ = 0x8000;
  let index = 0;
  let res = '';
  while (index < u8.length) {
    res += String.fromCharCode.apply(null, u8.subarray(index, Math.min(index + CHUNK_SZ, u8.length)));
    index += CHUNK_SZ;
  }
  return btoa(res);
}
const data_b64 = uint8ToBase64(rgb);
```

### Example fetch (Encrypt image)
```js
fetch('http://localhost:8000/encrypt-image', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    image_meta: { width: canvas.width, height: canvas.height, mode: 'RGB', data_b64 },
    key: 'your-key-here',
    sbox_type: 'aes' // or 'k44' or 'custom'
  })
}).then(r => r.json()).then(json => {
  // json.image_meta.data_b64 adalah cipher bytes base64
});
```

### Example fetch (Save S-box)
```js
fetch('http://localhost:8000/sboxes', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({ name: 'mybox', sbox: [0,1,2,...,255] })
}).then(r => r.json()).then(console.log);
```

### Catatan penting untuk frontend
- CORS: pastikan server `ALLOWED_ORIGINS` menyertakan domain frontend atau `*` untuk pengembangan lokal.
- Key semantics: key dipotong/di-pad ke 16 byte dan diulang; frontend tidak perlu melakukan padding sendiri.
- Ukuran payload: untuk gambar besar, pertimbangkan melakukan resize/thumbnail sebelum mengirim (batasi payload agar server tetap responsif).
- Error handling: tangani status 400/404/500. Backend mengembalikan pesan detail pada error 4xx.
- Keamanan: pertimbangkan menambahkan otentikasi (API key / Bearer token) untuk endpoint penulisan (`POST /sboxes`) pada production.

### Menampilkan hasil image di frontend
- Setelah menerima `image_meta` dengan `data_b64`, decode base64 ke Uint8Array dan gunakan `ImageData` + `putImageData` ke canvas.

```js
function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
// Rekonstruksi RGB into Uint8ClampedArray with alpha 255 if perlu
```

### Metrics & histograms (opsional)
- Jika Anda ingin visualisasi (entropy, UACI, NPCR, histogram), beritahu saya dan saya bisa menambahkan endpoint yang mengembalikan:
  - JSON metrics per channel
  - Path URL ke histogram images (disimpan di `Backend/output_images/`) untuk ditampilkan di frontend

---

Jika mau, saya akan tambahkan contoh request JavaScript (fetch) ke README dan/atau endpoint `GET /metrics` untuk memudahkan frontend menampilkan statistik; pilih opsi mana yang mau dibuat selanjutnya.
