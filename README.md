✅ Fitur Custom Affine Matrix - Selesai
Saya telah menambahkan fitur custom affine matrix ke main_app.py dengan beberapa fitur utama:

Fitur Utama:
parse_number() - Parser fleksibel yang mendukung 3 format:

Hex: 0x57, FF (dengan/tanpa prefix 0x)
Binary: 0b10101011, 10101011 (dengan/tanpa prefix 0b)
Decimal: 87, 255
generate_custom_matrix_from_row() - Auto-generate 8 rows dari 1 row input:

Row pertama: dari user input
Row 1-7: hasil left-rotation bit dari row 0
Contoh: input 0xBA → row 1 = 0x75, row 2 = 0xEA, dst.
ask_custom_matrix() - Menu interaktif:

Tanya user: "Tambah custom matrix? (y/n)"
Jika 'y': input 1 row dan auto-generate sisanya
Jika 'n': skip dan hanya analisis AES vs K44
print_matrix_comparison() - Tabel perbandingan:

2 matrices (AES + K44) jika user skip
3 matrices (AES + K44 + Custom) jika user input
Output Program:
Langkah 1-4: Menampilkan 3 S-box hex table (atau 2 jika skip)
Perbandingan matrices: Tabel dengan row-pair values
Langkah 5-6: Analisis 10 metrik kriptografi
Tabel komparasi: 2 atau 3 kolom hasil metrik
Cara Menggunakan:

1. Jalankan: python main_app.py
2. Pilih: y (untuk tambah custom) atau n (skip)
3. Input format bebas:
   - Hex:     0x57, FF, 0xFF
   - Binary:  0b10101011, 10101011
   - Decimal: 87, 255
   
Semua fitur sudah teruji dan berfungsi dengan baik! ✓