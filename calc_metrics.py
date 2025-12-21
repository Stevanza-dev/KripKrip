import json
import sys
import os

# Add parent directory to path to handle imports
sys.path.append(os.getcwd())

from Backend.core_logic import GaloisFieldAES, generate_full_sbox, MATRIX_AES, MATRIX_K44
from Backend.main_app import calc_nl, calc_sac, calc_bic, calc_lat_dap_du, calc_ad, calc_to, calc_ci

def analyze(sbox):
    nl = calc_nl(sbox)
    sac = calc_sac(sbox)
    bic_nl, bic_sac = calc_bic(sbox)
    lap, dap, du = calc_lat_dap_du(sbox)
    ad = calc_ad(sbox)
    to = calc_to(sbox)
    ci = calc_ci(sbox)
    return {
        'nonlinearity': float(nl),
        'sac': float(sac),
        'bic_nl': float(bic_nl),
        'bic_sac': float(bic_sac),
        'lap': float(lap),
        'dap': float(dap),
        'differential_uniformity': int(du),
        'algebraic_degree': int(ad),
        'transparency_order': float(to),
        'correlation_immunity': int(ci)
    }

if __name__ == "__main__":
    print("Generating sboxes...")
    gf = GaloisFieldAES()
    aes_sbox = generate_full_sbox(gf, MATRIX_AES)
    k44_sbox = generate_full_sbox(gf, MATRIX_K44)

    print("Analyzing AES...")
    aes_metrics = analyze(aes_sbox)
    
    print("Analyzing K44...")
    k44_metrics = analyze(k44_sbox)

    output = {
        "aes_metrics": aes_metrics,
        "k44_metrics": k44_metrics,
        "aes_sbox": aes_sbox,
        "k44_sbox": k44_sbox
    }
    
    with open('metrics_dump.json', 'w') as f:
        json.dump(output, f)
    
    print("Done")
