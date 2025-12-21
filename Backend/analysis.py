import math
from .core_logic import GaloisFieldAES, generate_full_sbox, check_bijective, MATRIX_AES, MATRIX_K44, CONST_C

# Helper Functions
def popcount(n):
    return bin(n).count('1')

def parity(n):
    return popcount(n) % 2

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

# Metric Calculators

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
    """9. Transparency Order (TO) - Simplified AC Max Proxy"""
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
    return max_ac

def calc_ci(sbox):
    """10. Correlation Immunity (CI)"""
    min_ci = 8
    for mask_out in range(1, 256):
        truth_table = [1 if parity(sbox[x] & mask_out) == 0 else -1 for x in range(256)]
        spectrum = fwht(truth_table)
        
        current_ci = -1
        for t in range(1, 9):
            is_zero = True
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


def run_full_analysis(sbox):
    nl = calc_nl(sbox)
    sac = calc_sac(sbox)
    bic_nl, bic_sac = calc_bic(sbox)
    lap, dap, du = calc_lat_dap_du(sbox)
    ad = calc_ad(sbox)
    to = calc_to(sbox)
    ci = calc_ci(sbox)
    
    return {
        "NL": nl, "SAC": sac, "BIC-NL": bic_nl, "BIC-SAC": bic_sac,
        "LAP": lap, "DAP": dap, "DU": du, "AD": ad, "TO": to, "CI": ci
    }


def generate_custom_matrix_from_row(first_row):
    """
    Generate 8x8 affine matrix dari 1 row pertama.
    """
    matrix = []
    for i in range(8):
        rotated = first_row
        for _ in range(i):
            rotated = ((rotated << 1) | (rotated >> 7)) & 0xFF
        matrix.append(rotated)
    return matrix

IDEAL_VALUES = {
    "NL": 112,
    "SAC": 0.5,
    "BIC-NL": 112,
    "BIC-SAC": 0.5,
    "LAP": 0.0625,
    "DAP": 0.015625,
    "DU": 4,
    "AD": 7,
    "TO": 0,    # Lower is better
    "CI": 1     # Higher is better, but typical 0
}
