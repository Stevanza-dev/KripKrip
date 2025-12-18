import sys

# ============================================================================
# LANGKAH 1: DEFINISI MATRIKS AFFINE (EKSPLORASI)
# ============================================================================

# Konstanta Additive (C) yang digunakan di AES dan Paper (0x63 = 01100011)
CONST_C = 0x63

# Matriks K44 (Proposal Paper) - Diambil dari struktur data riset
# Urutan: Row 0 (atas) sampai Row 7 (bawah)
MATRIX_K44 = [
    0b01010111, # Row 0
    0b10101011, # Row 1
    0b11010101, # Row 2
    0b11101010, # Row 3
    0b01110101, # Row 4
    0b10111010, # Row 5
    0b01011101, # Row 6
    0b10101110  # Row 7
]

# Matriks AES Standar (Rijndael) - Untuk Perbandingan
MATRIX_AES = [
    0b11110001, # Row 0
    0b11100011, # Row 1
    0b11000111, # Row 2
    0b10001111, # Row 3
    0b00011111, # Row 4
    0b00111110, # Row 5
    0b01111100, # Row 6
    0b11111000  # Row 7
]

# ============================================================================
# LANGKAH 2: OPERASI GALOIS FIELD (INVERSE)
# ============================================================================

class GaloisFieldAES:
    def __init__(self):
        # Polinomial Tak Tereduksi: x^8 + x^4 + x^3 + x + 1 (0x11B)
        self.poly = 0x11B
        self.exp = [0] * 512
        self.log = [0] * 256
        self._build_tables()

    def _build_tables(self):
        """Membuat tabel log/exp untuk inversi cepat"""
        val = 1
        for i in range(255):
            self.exp[i] = val
            if i < 255: self.log[val] = i
            val <<= 1
            if val & 0x100: val ^= self.poly
            val ^= self.exp[i] # Perkalian x(x+1) basis generator 3
        
        for i in range(255, 512):
            self.exp[i] = self.exp[i - 255]

    def get_inverse(self, val):
        """Mencari invers multiplikatif di GF(2^8)"""
        if val == 0: return 0
        return self.exp[255 - self.log[val]]

# ============================================================================
# LANGKAH 3: TRANSFORMASI AFFINE (KONSTRUKSI S-BOX)
# ============================================================================

def affine_transform(byte_input, matrix, constant):
    """
    Menghitung: (Matrix * byte_input) XOR Constant
    Dilakukan menggunakan operasi bitwise.
    """
    result = 0
    for i in range(8): # Loop setiap baris matriks
        # Operasi AND antara baris matriks dan byte input
        row_val = matrix[i] & byte_input
        
        # Hitung parity (jumlah bit 1) modulo 2
        # Ini setara dengan perkalian matriks di GF(2)
        parity = 0
        while row_val:
            parity ^= (row_val & 1)
            row_val >>= 1
            
        # Set bit ke-i pada hasil jika parity ganjil
        result |= (parity << i)
    
    # Terakhir, XOR dengan konstanta
    return result ^ constant

def generate_full_sbox(gf, matrix):
    sbox = []
    for x in range(256):
        # 1. Ambil Invers (Langkah 2)
        inv_x = gf.get_inverse(x)
        # 2. Transformasi Affine (Langkah 3)
        val = affine_transform(inv_x, matrix, CONST_C)
        sbox.append(val)
    return sbox

# ============================================================================
# LANGKAH 4: VALIDASI (BALANCE & BIJECTIVE) & DISPLAY
# ============================================================================

def check_bijective(sbox):
    """Memastikan S-box memiliki 256 nilai unik"""
    unique_count = len(set(sbox))
    return unique_count == 256

def print_hex_table(name, sbox):
    print(f"\n=== OUTPUT S-BOX: {name} ===")
    
    # Validasi Langkah 4
    is_valid = check_bijective(sbox)
    status = "VALID (Bijective)" if is_valid else "INVALID (Gagal)"
    print(f"Status Langkah 4: {status}\n")
    
    # Print Header
    print("     " + " ".join([f"{i:02X}" for i in range(16)]))
    print("   " + "-"*48)
    
    # Print Rows
    for r in range(16):
        row_hex = [f"{sbox[r*16 + c]:02X}" for c in range(16)]
        print(f"{r:01X}0 | " + " ".join(row_hex))
    print("-" * 50)

# ============================================================================
# MAIN EXECUTION
# ============================================================================

if __name__ == "__main__":
    # Inisialisasi Matematika GF(2^8)
    gf = GaloisFieldAES()
    
    print("GENERASI S-BOX LANGKAH 1-4")
    print("Berdasarkan Paper: AES S-box modification uses affine matrices exploration")
    
    # 1. Generate & Print AES S-box
    sbox_aes = generate_full_sbox(gf, MATRIX_AES)
    print_hex_table("AES STANDARD", sbox_aes)
    
    # 2. Generate & Print K44 S-box
    sbox_k44 = generate_full_sbox(gf, MATRIX_K44)
    print_hex_table("PROPOSED K44 (PAPER)", sbox_k44)