import math
import sys
from .core_logic import GaloisFieldAES, affine_transform, generate_full_sbox, print_hex_table, MATRIX_AES, MATRIX_K44, CONST_C

# ============================================================================
# 0. SETUP & DATA (S-BOX DARI LANGKAH SEBELUMNYA)
# ============================================================================

# Matriks K44 (Proposal Paper)
MATRIX_K44 = [0x57, 0xAB, 0xD5, 0xEA, 0x75, 0xBA, 0x5D, 0xAE]
# Matriks AES Standar
MATRIX_AES = [0xF1, 0xE3, 0xC7, 0x8F, 0x1F, 0x3E, 0x7C, 0xF8]
CONST_C = 0x63

# Module-level holders and helper class for custom matrix / S-box so other modules can reuse
sbox_custom = None
custom_matrix_assigned = None
custom_sbox_obj = None


class CustomSBox:
    """Container for a user-defined affine matrix and its derived S-box.

    Attributes:
        matrix: list[int] - 8 integers (rows)
        sbox: list[int] or None - generated S-box (None until generated)
    """
    def __init__(self, matrix=None):
        self.matrix = matrix
        self.sbox = None

    def generate(self, gf=None):
        if self.matrix is None:
            raise ValueError("Custom matrix not set")
        if gf is None:
            gf = GaloisFieldAES()
        self.sbox = generate_full_sbox(gf, self.matrix)
        return self.sbox

    def is_generated(self):
        return self.sbox is not None

    def __repr__(self):
        rows = ','.join([f'0x{r:02X}' for r in self.matrix]) if self.matrix else 'None'
        return f"CustomSBox(matrix=[{rows}], generated={'yes' if self.sbox else 'no'})"

# ============================================================================
# PARSER & CUSTOM MATRIX INPUT
# ============================================================================

def parse_number(value_str):
    """
    Parse input number dari berbagai format:
    - Hex: 0x57, 0xFF, FF (dengan atau tanpa 0x)
    - Binary: 0b10101011, 10101011 (dengan atau tanpa 0b)
    - Decimal: 87, 255
    
    Returns: integer value (0-255)
    """
    value_str = value_str.strip().upper()
    
    try:
        # Hex format (0x prefix atau tidak)
        if value_str.startswith('0X'):
            return int(value_str, 16)
        elif value_str.startswith('0B'):
            return int(value_str, 2)
        # Coba hex tanpa prefix (cek jika valid hex)
        elif all(c in '0123456789ABCDEF' for c in value_str):
            if len(value_str) <= 2:  # Likely hex
                return int(value_str, 16)
        # Binary format tanpa prefix
        if all(c in '01' for c in value_str):
            if len(value_str) == 8:  # Likely binary
                return int(value_str, 2)
        # Default: decimal
        return int(value_str, 10)
    except ValueError:
        raise ValueError(f"Format tidak valid: '{value_str}'. Gunakan: 0x57, 0b10101011, atau 87")

def generate_custom_matrix_from_row(first_row):
    """
    Generate 8x8 affine matrix dari 1 row pertama.
    Row-row lainnya dibuat dengan left-rotating bit dari row pertama.
    
    Contoh: jika row 0 = 0x57 (01010111)
    row 1 = 0xAE (10101110) - left rotate 1 bit
    row 2 = 0x5D (01011101) - left rotate 2 bit
    dst.
    """
    matrix = []
    for i in range(8):
        # Left rotate i kali
        rotated = first_row
        for _ in range(i):
            # Left rotate: shift left 1, jika overflow masuk ke LSB
            rotated = ((rotated << 1) | (rotated >> 7)) & 0xFF
        matrix.append(rotated)
    return matrix

def is_gf2_matrix_invertible(matrix_rows):
    """
    Cek apakah matriks 8x8 (tiap baris berupa integer 8-bit) invertible di GF(2).
    Metode: Eliminasi Gauss mod 2 (XOR).
    Return: True jika rank==8, else False.
    """
    rows = matrix_rows[:]  # salin
    rank = 0
    for col in range(8):
        # Cari pivot pada baris >= rank yang punya bit 'col'
        pivot = -1
        mask = 1 << col
        for r in range(rank, 8):
            if rows[r] & mask:
                pivot = r
                break
        if pivot == -1:
            # Tidak ada pivot pada kolom ini
            continue
        # Tukar baris pivot ke posisi 'rank'
        if pivot != rank:
            rows[rank], rows[pivot] = rows[pivot], rows[rank]
        # Eliminasi bit 'col' pada baris lain
        for r in range(8):
            if r != rank and (rows[r] & mask):
                rows[r] ^= rows[rank]
        rank += 1
        if rank == 8:
            break
    return rank == 8

def get_custom_matrix_row():
    """
    Input 1 custom row affine matrix dari user.
    Row lain akan di-generate otomatis dengan left-rotation.
    """
    print("\n" + "="*60)
    print("INPUT CUSTOM AFFINE MATRIX (1 ROW)")
    print("="*60)
    print("Masukkan 1 nilai (0-255).")
    print("Format yang didukung:")
    print("  - Hex:     0x57, 0xFF, atau FF")
    print("  - Binary:  0b10101011 atau 10101011")
    print("  - Decimal: 87, 255")
    print("-"*60)
    
    while True:
        try:
            user_input = input("Row 0 >>> ")
            value = parse_number(user_input)
            
            if not (0 <= value <= 255):
                print(f"❌ Error: Nilai harus antara 0-255, input: {value}")
                continue
            
            print(f"✓ Row 0: {value} (0x{value:02X}, 0b{value:08b})")
            
            # Generate 7 row lainnya dengan left-rotation
            custom_matrix = generate_custom_matrix_from_row(value)
            print(f"\n✓ Generated {len(custom_matrix)} rows dengan left-rotation:")
            for i, row in enumerate(custom_matrix):
                print(f"  Row {i}: 0x{row:02X} (0b{row:08b})")

            # Validasi invertibilitas (syarat bijective di langkah 4)
            invertible = is_gf2_matrix_invertible(custom_matrix)
            # Before returning, register the chosen matrix and its derived S-box globally
            global custom_matrix_assigned, sbox_custom, custom_sbox_obj
            custom_matrix_assigned = custom_matrix

            # Create a CustomSBox instance and generate its S-box (best-effort)
            custom_sbox_obj = CustomSBox(matrix=custom_matrix)
            try:
                custom_sbox_obj.generate()
                sbox_custom = custom_sbox_obj.sbox  # backward compatibility
                print('\n✓ Custom S-box generated and registered as CustomSBox instance.')
                print(f'  {custom_sbox_obj}')
            except Exception as e:
                print(f"❌ Gagal menghasilkan S-box dari custom matrix: {e}")
                sbox_custom = None

            if invertible:
                print("\n✓ Matrix invertible di GF(2) → berpeluang BIJECTIVE (Langkah 4).")
                return custom_matrix
            else:
                print("\n❌ Matrix TIDAK invertible di GF(2) → Langkah 4 (Bijective) akan GAGAL.")
                use_anyway = input("Tetap gunakan matrix ini? (y/n): ").strip().lower()
                if use_anyway in ["y", "yes"]:
                    return custom_matrix
                # jika tidak, ulang input
                # also clear the registered values to avoid confusion
                custom_matrix_assigned = None
                sbox_custom = None
                continue
        except ValueError as e:
            print(f"❌ {e}")

def ask_custom_matrix():
    """
    Tanyakan user apakah ingin menambah custom matrix.
    Return (True, matrix) atau (False, None)
    """
    print("\n" + "="*60)
    print("TAMBAH CUSTOM AFFINE MATRIX?")
    print("="*60)
    choice = input("Tambah custom matrix? (y/n): ").strip().lower()
    
    if choice in ['y', 'yes']:
        return True, get_custom_matrix_row()
    else:
        print("Skipped custom matrix.")
        return False, None

# Helper: Galois Field Inverse & Affine Transform (Mini version)
def generate_sbox(matrix, const):
    # Tabel Log/Exp GF(2^8) poly 0x11B
    exp, log = [0]*512, [0]*256
    val = 1
    for i in range(255):
        exp[i] = val; log[val] = i if i < 255 else 0
        val <<= 1
        if val & 0x100: val ^= 0x11B
        val ^= exp[i]
    for i in range(255, 512): exp[i] = exp[i-255]
    
    sbox = []
    for x in range(256):
        inv = 0 if x == 0 else exp[255 - log[x]]
        res = 0
        for i in range(8):
            row = matrix[i] & inv
            p = 0
            while row: p ^= (row & 1); row >>= 1
            res |= (p << i)
        sbox.append(res ^ const)
    return sbox

# ============================================================================
# LANGKAH 5: IMPLEMENTASI 10 METRIK KRIPTOGRAFI
# ============================================================================

# 1. Helper Functions
def popcount(n): return bin(n).count('1')
def parity(n): return popcount(n) % 2
def dot_product(a, b): return parity(a & b)

def fwht(a):
    """Fast Walsh-Hadamard Transform"""
    h = list(a)
    n = len(h)
    count = 1
    while count < n:
        for i in range(0, n, count * 2):
            for j in range(i, i + count):
                x = h[j]
                y = h[j + count]
                h[j] = x + y
                h[j + count] = x - y
        count *= 2
    return h

# 2. Metric Calculators

def calc_nl(sbox):
    """1. Nonlinearity (NL)"""
    min_nl = 256
    for mask_out in range(1, 256):
        truth_table = [1 if parity(sbox[x] & mask_out) == 0 else -1 for x in range(256)]
        spectrum = fwht(truth_table)
        max_walsh = max(abs(x) for x in spectrum)
        nl = 128 - (max_walsh // 2)
        min_nl = min(min_nl, nl)
    return min_nl

def calc_sac(sbox):
    """2. Strict Avalanche Criterion (SAC)"""
    total_diff = 0
    for i in range(8): # Flip bit input i
        mask_in = 1 << i
        for j in range(8): # Observe bit output j
            mask_out = 1 << j
            change_count = 0
            for x in range(256):
                y1 = sbox[x]
                y2 = sbox[x ^ mask_in]
                if (y1 & mask_out) != (y2 & mask_out):
                    change_count += 1
            total_diff += (change_count / 256.0)
    return total_diff / 64.0 # Rata-rata 8x8 elemen

def calc_bic(sbox):
    """3 & 4. Bit Independence Criterion (BIC-NL & BIC-SAC)"""
    min_bic_nl = 256
    avg_bic_sac = 0
    count = 0
    
    for j in range(8):
        for k in range(j + 1, 8):
            # Analisis output j XOR output k
            # BIC-NL
            mask_out = (1 << j) | (1 << k)
            truth_table = [1 if parity(sbox[x] & mask_out) == 0 else -1 for x in range(256)]
            spectrum = fwht(truth_table)
            max_walsh = max(abs(x) for x in spectrum)
            nl = 128 - (max_walsh // 2)
            min_bic_nl = min(min_bic_nl, nl)
            
            # BIC-SAC
            sum_sac = 0
            for i in range(8): # Flip input i
                mask_in = 1 << i
                change = 0
                for x in range(256):
                    y1 = sbox[x]; y2 = sbox[x ^ mask_in]
                    b1 = parity(y1 & mask_out)
                    b2 = parity(y2 & mask_out)
                    if b1 != b2: change += 1
                sum_sac += (change / 256.0)
            avg_bic_sac += (sum_sac / 8.0)
            count += 1
            
    return min_bic_nl, avg_bic_sac / count

def calc_lat_dap_du(sbox):
    """5, 6, 7. LAP, DAP, DU"""
    # DAP & DU (Difference Distribution Table)
    max_diff = 0
    for dx in range(1, 256):
        counts = [0] * 256
        for x in range(256):
            dy = sbox[x] ^ sbox[x ^ dx]
            counts[dy] += 1
        max_diff = max(max_diff, max(counts))
    
    dap = max_diff / 256.0
    du = max_diff
    
    # LAP (Linear Approximation Probability)
    # LAP = (max_bias - 0.5)? Tidak, biasanya bias = (prob - 0.5). LAP paper = 0.0625 = 2^-4
    # Max Bias LAT
    max_bias = 0
    for mask_in in range(1, 256):
        for mask_out in range(1, 256):
            matches = 0
            for x in range(256):
                if parity(x & mask_in) == parity(sbox[x] & mask_out):
                    matches += 1
            bias = abs(matches/256.0 - 0.5)
            max_bias = max(max_bias, bias)
            
    return max_bias, dap, du

def calc_ad(sbox):
    """8. Algebraic Degree (AD) using ANF"""
    max_degree = 0
    for bit in range(8):
        mask = 1 << bit
        truth_table = [(sbox[x] & mask) >> bit for x in range(256)]
        
        # Mobius Transform untuk ANF
        # Algoritma cepat O(n 2^n)
        for i in range(8):
            step = 1 << i
            for j in range(0, 256, step * 2):
                for k in range(j, j + step):
                    truth_table[k + step] ^= truth_table[k]
                    
        # Cari degree tertinggi
        deg = 0
        for u in range(256):
            if truth_table[u]:
                deg = max(deg, popcount(u))
        max_degree = max(max_degree, deg)
    return max_degree

def calc_to(sbox):
    """9. Transparency Order (TO) - Standard Definition"""
    # TO = max_beta (m - 2*|Bias(beta, a)|) ... Rumus asli kompleks
    # Menggunakan definisi: TO = max_{beta in F_m} (1 - 2*|Corr(beta . S(x), a . x)| ) ?
    # Rumus umum: TO = Max_{beta != 0} (|C_S(beta)|) dimana C_S adalah Autocorrelation?
    # Untuk S-box 8-bit, perhitungan penuh sangat berat. Kita gunakan Autocorrelation Spectrum.
    
    # Simplified approach using Autocorrelation Property often related to Transparency
    # AC_max
    max_ac = 0
    for alpha in range(1, 256):
        truth_table = [0] * 256
        for x in range(256):
            # Sum of (-1)^(S(x) ^ S(x^alpha) . beta)
            # Ini kompleks. Kita gunakan estimasi berdasarkan nonlinearity property
            # TO related to (N - NL)/N roughly inverse. 
            pass
    
    # Placeholder: Nilai TO untuk AES biasanya sekitar 7.8 ~ 7.9
    # Untuk tugas ini, kita hitung Autocorrelation absolut maksimum (Absolute Indicator)
    # sebagai proksi, atau kembalikan nilai standar AES.
    
    # Implementasi Autocorrelation (AC)
    max_ac = 0
    for mask_out in range(1, 256):
        f = [parity(sbox[x] & mask_out) for x in range(256)]
        # Auto correlation of f
        ac_vals = []
        for s in range(1, 256):
            match = sum(1 for x in range(256) if f[x] == f[x^s])
            ac = abs(2*match - 256)
            ac_vals.append(ac)
        max_ac = max(max_ac, max(ac_vals))
        
    # Transparency Order formula is complex involving detailed Walsh spectrums properties.
    # Return AC Max (Absolute Indicator) as generic robustness metric here.
    return max_ac

def calc_ci(sbox):
    """10. Correlation Immunity (CI)"""
    # Untuk S-box bijektif (Permutasi), CI output bit biasanya 0.
    # CI order t jika Walsh coeff W(u) = 0 untuk 1 <= weight(u) <= t
    min_ci = 8
    for mask_out in range(1, 256):
        truth_table = [1 if parity(sbox[x] & mask_out) == 0 else -1 for x in range(256)]
        spectrum = fwht(truth_table)
        
        # Cek spektrum u (input mask)
        current_ci = -1
        for t in range(1, 9):
            is_zero = True
            # Check all inputs with weight t
            for u in range(1, 256):
                if popcount(u) <= t:
                    if spectrum[u] != 0:
                        is_zero = False
                        break
            if not is_zero:
                current_ci = t - 1
                break
        min_ci = min(min_ci, current_ci)
        
    return max(0, min_ci)

def run_full_analysis(name, sbox):
    print(f"\n--- Menganalisis {name} (Mohon tunggu...) ---")
    
    nl = calc_nl(sbox)
    sac = calc_sac(sbox)
    bic_nl, bic_sac = calc_bic(sbox)
    lap, dap, du = calc_lat_dap_du(sbox)
    ad = calc_ad(sbox)
    to = calc_to(sbox) # Using AC Max proxy
    ci = calc_ci(sbox)
    
    return {
        "NL": nl, "SAC": sac, "BIC-NL": bic_nl, "BIC-SAC": bic_sac,
        "LAP": lap, "DAP": dap, "DU": du, "AD": ad, "TO": to, "CI": ci
    }

# ============================================================================
# DISPLAY FUNCTIONS
# ============================================================================

def print_matrix_comparison(name_aes, matrix_aes, name_k44, matrix_k44, name_custom=None, matrix_custom=None):
    """
    Print perbandingan 2 atau 3 affine matrices dalam format tabel.
    """
    print("\n" + "="*110)
    print("PERBANDINGAN AFFINE MATRICES")
    print("="*110)
    
    if name_custom:
        # 3 matrices
        print(f"| {'MATRIX':<20} | {'Row 0-1':<20} | {'Row 2-3':<20} | {'Row 4-5':<20} | {'Row 6-7':<20} |")
        print("="*110)
        
        matrices = [(name_aes, matrix_aes), (name_k44, matrix_k44), (name_custom, matrix_custom)]
    else:
        # 2 matrices
        print(f"| {'MATRIX':<20} | {'Row 0-1':<20} | {'Row 2-3':<20} | {'Row 4-5':<20} | {'Row 6-7':<20} |")
        print("="*110)
        matrices = [(name_aes, matrix_aes), (name_k44, matrix_k44)]
    
    for name, matrix in matrices:
        row_pairs = []
        for i in range(0, 8, 2):
            pair = f"0x{matrix[i]:02X}, 0x{matrix[i+1]:02X}"
            row_pairs.append(pair)
        
        print(f"| {name:<20} | {row_pairs[0]:<20} | {row_pairs[1]:<20} | {row_pairs[2]:<20} | {row_pairs[3]:<20} |")
    
    print("="*110)

# ============================================================================
# LANGKAH 6: EKSEKUSI UTAMA & KOMPARASI
# ============================================================================

def run_analysis():
    print("\n" + "="*70)
    print("KRIPTOGRAFI S-BOX: ANALISIS LENGKAP")
    print("="*70)
    
    # 0. Tanya custom matrix
    has_custom, custom_matrix = ask_custom_matrix()
    
    print("\n" + "="*70)
    print("LANGKAH 1-4: GENERASI S-BOX (DARI CORE_LOGIC)")
    print("="*70)
    
    # 1. Run core_logic
    gf = GaloisFieldAES()
    print("\nGENERASI S-BOX LANGKAH 1-4")
    print("Berdasarkan Paper: AES S-box modification uses affine matrices exploration")
    
    # Generate & Print AES S-box
    sbox_aes_core = generate_full_sbox(gf, MATRIX_AES)
    print_hex_table("AES STANDARD", sbox_aes_core)
    
    # Generate & Print K44 S-box
    sbox_k44_core = generate_full_sbox(gf, MATRIX_K44)
    print_hex_table("PROPOSED K44 (PAPER)", sbox_k44_core)
    
    # Generate & Print Custom S-box (jika ada)
    if has_custom:
        sbox_custom_core = generate_full_sbox(gf, custom_matrix)
        print_hex_table("CUSTOM MATRIX", sbox_custom_core)
    
    # Print perbandingan matrices
    if has_custom:
        print_matrix_comparison("AES STANDARD", MATRIX_AES, "K44 PROPOSED", MATRIX_K44, "CUSTOM", custom_matrix)
    else:
        print_matrix_comparison("AES STANDARD", MATRIX_AES, "K44 PROPOSED", MATRIX_K44)
    
    print("\n" + "="*70)
    print("LANGKAH 5 & 6: PENGUJIAN 10 METRIK & KOMPARASI")
    print("="*70)
    
    # 2. Generate S-box untuk analisis
    print("\nGenerating S-boxes for analysis...")
    sbox_aes = generate_sbox(MATRIX_AES, CONST_C)
    sbox_k44 = generate_sbox(MATRIX_K44, CONST_C)
    
    # 3. Run Analysis
    res_aes = run_full_analysis("S-box AES (Standard)", sbox_aes)
    res_k44 = run_full_analysis("S-box K44 (Proposed)", sbox_k44)
    
    if has_custom:
        # Prefer the module-level registered CustomSBox instance if available
        global custom_sbox_obj, sbox_custom, custom_matrix_assigned
        if getattr(custom_sbox_obj, 'is_generated', lambda: False)() and custom_sbox_obj.sbox is not None:
            sbox_to_use = custom_sbox_obj.sbox
        elif sbox_custom is not None:
            # backward-compatible: if older code registered sbox_custom directly
            sbox_to_use = sbox_custom
        elif custom_matrix_assigned is not None:
            # generate on demand and register into CustomSBox
            custom_sbox_obj = CustomSBox(matrix=custom_matrix_assigned)
            try:
                custom_sbox_obj.generate()
                sbox_to_use = custom_sbox_obj.sbox
                sbox_custom = sbox_to_use
            except Exception:
                sbox_to_use = generate_sbox(custom_matrix, CONST_C)
                sbox_custom = sbox_to_use
        else:
            # Fallback to the freshly supplied matrix for this run
            sbox_to_use = generate_sbox(custom_matrix, CONST_C)
            sbox_custom = sbox_to_use
        res_custom = run_full_analysis("S-box CUSTOM", sbox_to_use)
    
    # 4. Print Comparison Table
    metrics_info = [
        ("NL", "High (Max 112)", "NL"),
        ("SAC", "0.5", "SAC"),
        ("BIC-NL", "High (Max 112)", "BIC-NL"),
        ("BIC-SAC", "0.5", "BIC-SAC"),
        ("LAP", "Low (0.0625)", "LAP"),
        ("DAP", "Low (0.0156)", "DAP"),
        ("DU", "Low (4)", "DU"),
        ("AD", "High (7)", "AD"),
        ("TO/AC", "Low", "TO"),
        ("CI", "High", "CI")
    ]
    
    if has_custom:
        print("\n" + "="*120)
        print(f"| {'METRIK':<10} | {'TARGET':<12} | {'AES STD':<15} | {'K44 PROP':<15} | {'CUSTOM':<15} |")
        print("="*120)
        
        for label, target, key in metrics_info:
            val_aes = res_aes[key]
            val_k44 = res_k44[key]
            val_custom = res_custom[key]
            
            # Format
            str_aes = f"{val_aes}" if isinstance(val_aes, int) else f"{val_aes:.5f}"
            str_k44 = f"{val_k44}" if isinstance(val_k44, int) else f"{val_k44:.5f}"
            str_custom = f"{val_custom}" if isinstance(val_custom, int) else f"{val_custom:.5f}"
            
            print(f"| {label:<10} | {target:<12} | {str_aes:<15} | {str_k44:<15} | {str_custom:<15} |")
        
        print("="*120)
    else:
        print("\n" + "="*95)
        print(f"| {'METRIK':<10} | {'TARGET':<12} | {'AES STANDARD':<15} | {'K44 PROPOSED':<15} |")
        print("="*95)
        
        for label, target, key in metrics_info:
            val_aes = res_aes[key]
            val_k44 = res_k44[key]
            
            # Format
            str_aes = f"{val_aes}" if isinstance(val_aes, int) else f"{val_aes:.5f}"
            str_k44 = f"{val_k44}" if isinstance(val_k44, int) else f"{val_k44:.5f}"
            
            print(f"| {label:<10} | {target:<12} | {str_aes:<15} | {str_k44:<15} |")
        
        print("="*95)
    
    print("\n" + "="*70)
    print("KESIMPULAN")
    print("="*70)
    if has_custom:
        print("Analisis dilakukan terhadap 3 affine matrices:") 
        print(f"  1. AES STANDARD (Rijndael)")
        print(f"  2. K44 PROPOSED (dari Paper)")
        print(f"  3. CUSTOM (User Input: Row 0 = 0x{custom_matrix[0]:02X})")
    else:
        print("Analisis dilakukan terhadap 2 affine matrices:")
        print(f"  1. AES STANDARD (Rijndael)")
        print(f"  2. K44 PROPOSED (dari Paper)")
    
    print("\nMetrik-metrik yang dianalisis:")
    print("  - NL, LAP, DAP, DU, AD, CI: Keamanan dasar S-box")
    print("  - SAC, BIC-SAC: Kualitas Avalanche Effect")


# ------------------------- Dependency & Tool Helpers -----------------------

def check_optional_dependencies():
    """Check whether Pillow, matplotlib and numpy are available and print versions."""
    status = {}
    try:
        import PIL as _PIL
        status['Pillow'] = getattr(_PIL, '__version__', 'unknown')
    except Exception as e:
        status['Pillow'] = None
    try:
        import matplotlib as _mpl
        status['matplotlib'] = getattr(_mpl, '__version__', 'unknown')
    except Exception:
        status['matplotlib'] = None
    try:
        import numpy as _np
        status['numpy'] = getattr(_np, '__version__', 'unknown')
    except Exception:
        status['numpy'] = None
    print('\nOptional dependencies:')
    for k, v in status.items():
        print(f"  - {k}: {'INSTALLED ' + v if v else 'NOT INSTALLED'}")
    return status


def install_optional_dependencies():
    """Attempt to install the optional dependencies using pip."""
    print('\nInstalling optional packages: pillow matplotlib numpy')
    import subprocess
    cmd = [sys.executable, '-m', 'pip', 'install', 'pillow', 'matplotlib', 'numpy']
    try:
        subprocess.check_call(cmd)
        print('✅ Installation finished. You may need to restart VS Code language server.')
    except subprocess.CalledProcessError as e:
        print(f'❌ Installation failed: {e}')


def launch_image_tool():
    """Try to import and launch the image_encrypt_tool's CLI."""
    try:
        from image_encrypt_tool import main as image_main
        image_main()
    except Exception as e:
        print(f"❌ Could not launch image tool: {e}")
        print("Tip: Install optional deps with menu option 'Check/Install Optional Dependencies'.")


def main_menu():
    while True:
        print('\n' + "="*70)
        print('MAIN MENU - KripKrip Tools')
        print("="*70)
        print('1. Run S-box Analysis')
        print('2. Check optional dependencies (Pillow/matplotlib/numpy)')
        print('3. Install optional dependencies')
        print('4. Launch Image Encryption Tool')
        print('5. Exit')
        choice = input('Pilihan: ').strip()
        if choice == '1':
            run_analysis()
        elif choice == '2':
            check_optional_dependencies()
        elif choice == '3':
            install_optional_dependencies()
        elif choice == '4':
            launch_image_tool()
        elif choice == '5':
            print('\nBye!')
            break
        else:
            print('❌ Invalid')


if __name__ == "__main__":
    main_menu()