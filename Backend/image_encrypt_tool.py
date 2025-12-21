import os
import sys
import time
import math
import base64
from collections import Counter
from PIL import Image

try:
    import matplotlib.pyplot as plt
    import numpy as np
except Exception as e:
    plt = None
    np = None

from .core_logic import GaloisFieldAES, generate_full_sbox, MATRIX_AES, MATRIX_K44
from .main_app import parse_number, generate_custom_matrix_from_row
from . import main_app

import tempfile

# Pre-determine a writable output directory to avoid crashes on Vercel
BASE_OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'output_images')
TEMP_OUTPUT_DIR = os.path.join(tempfile.gettempdir(), 'kripkrip_images')

try:
    os.makedirs(BASE_OUTPUT_DIR, exist_ok=True)
    # Check writability
    test_file = os.path.join(BASE_OUTPUT_DIR, '.test')
    with open(test_file, 'w') as f:
        f.write('test')
    os.remove(test_file)
    OUTPUT_DIR = BASE_OUTPUT_DIR
except (OSError, PermissionError):
    os.makedirs(TEMP_OUTPUT_DIR, exist_ok=True)
    OUTPUT_DIR = TEMP_OUTPUT_DIR

# Precompute S-boxes using the same generator as main_app to keep names consistent
# (these variables mirror `main_app.py` naming: sbox_aes, sbox_k44, sbox_custom)
gf = GaloisFieldAES()
sbox_aes = generate_full_sbox(gf, MATRIX_AES)
sbox_k44 = generate_full_sbox(gf, MATRIX_K44)
sbox_custom = None

# ------------------------ Key & Byte helpers --------------------------------

def expand_key_bytes(key_str: str, length: int) -> bytes:
    """Pad or truncate the provided key to 16 bytes, then repeat to requested length."""
    if not key_str:
        raise ValueError("Key tidak boleh kosong")
    s = key_str.strip()
    # Try to interpret as hex
    try:
        if all(c in '0123456789abcdefABCDEF' for c in s) and len(s) % 2 == 0:
            kb = bytes.fromhex(s)
        else:
            kb = s.encode('utf-8')
    except Exception:
        kb = s.encode('utf-8')

    # Pad or truncate to 16 bytes (AES-128 key size semantics)
    if len(kb) >= 16:
        base_key = kb[:16]
    else:
        base_key = kb + bytes(16 - len(kb))

    # Repeat base_key to the required length for stream XOR
    repeats = (length // len(base_key)) + 1
    return (base_key * repeats)[:length]


def key_to_16_bytes(key_str: str) -> bytes:
    """Return key padded/truncated to exactly 16 bytes."""
    s = key_str.strip()
    try:
        if all(c in '0123456789abcdefABCDEF' for c in s) and len(s) % 2 == 0:
            kb = bytes.fromhex(s)
        else:
            kb = s.encode('utf-8')
    except Exception:
        kb = s.encode('utf-8')
    if len(kb) >= 16:
        return kb[:16]
    return kb + bytes(16 - len(kb))

# ------------------------ Image load/save helpers ---------------------------

def load_image(path: str):
    img = Image.open(path)
    mode = img.mode
    # Support RGB and L (grayscale). If other modes (P, CMYK), convert to RGB.
    if mode not in ('RGB', 'L', 'RGBA'):
        img = img.convert('RGB')
        mode = 'RGB'
    return img


def save_image(img: Image.Image, base_name: str, tag: str):
    ts = int(time.time())
    fname = f"{base_name}_{tag}_{ts}.png"
    path = os.path.join(OUTPUT_DIR, fname)
    img.save(path)
    return path

# ------------------------ Crypto primitives --------------------------------

def encrypt_bytes_bytes(data: bytes, key_bytes: bytes, sbox: list) -> bytes:
    out = bytearray(len(data))
    for i, b in enumerate(data):
        k = key_bytes[i % len(key_bytes)]
        x = b ^ k
        out[i] = sbox[x]
    return bytes(out)


def decrypt_bytes_bytes(data: bytes, key_bytes: bytes, inv_sbox: list) -> bytes:
    out = bytearray(len(data))
    for i, b in enumerate(data):
        inv = inv_sbox[b]
        k = key_bytes[i % len(key_bytes)]
        out[i] = inv ^ k
    return bytes(out)

# ------------------------ Metrics ------------------------------------------

def shannon_entropy(data: bytes) -> float:
    if not data:
        return 0.0
    cnt = Counter(data)
    n = len(data)
    ent = 0.0
    for c in cnt.values():
        p = c / n
        ent -= p * math.log2(p)
    return ent


def uaci_npcr(img1_bytes: bytes, img2_bytes: bytes, channels: int = 1):
    # img*_bytes are raw bytes length = w*h*channels
    if len(img1_bytes) != len(img2_bytes):
        raise ValueError("Images must have same size")
    n = len(img1_bytes)
    # NPCR: number of bytes different / n
    diff_count = sum(1 for a, b in zip(img1_bytes, img2_bytes) if a != b)
    npcr = diff_count / (n / channels) * 100.0 / channels  # percent per pixel averaged
    # UACI: average intensity diff normalized
    total = sum(abs(a - b) for a, b in zip(img1_bytes, img2_bytes))
    uaci = (total / (255 * n)) * 100.0
    return uaci, npcr

# For color images we also compute per-channel metrics

def per_channel_metrics(img1: Image.Image, img2: Image.Image):
    # Convert to same mode (RGB or L)
    mode = img1.mode
    if mode != img2.mode:
        raise ValueError('Image modes must match')
    if mode == 'L':
        b1 = img1.tobytes(); b2 = img2.tobytes()
        ent1 = shannon_entropy(b1); ent2 = shannon_entropy(b2)
        uaci, npcr = uaci_npcr(b1, b2, channels=1)
        return {
            'entropy_plain': ent1,
            'entropy_cipher': ent2,
            'uaci_percent': uaci,
            'npcr_percent': npcr
        }
    elif mode in ('RGB', 'RGBA'):
        chans1 = img1.split()
        chans2 = img2.split()
        results = {}
        ents1 = []; ents2 = []
        uacis = []; npcrs = []
        ch_names = ['R', 'G', 'B']
        for i in range(3):
            b1 = chans1[i].tobytes(); b2 = chans2[i].tobytes()
            ents1.append(shannon_entropy(b1)); ents2.append(shannon_entropy(b2))
            u, n = uaci_npcr(b1, b2, channels=1)
            uacis.append(u); npcrs.append(n)
        results['entropy_plain_channels'] = dict(zip(ch_names, ents1))
        results['entropy_cipher_channels'] = dict(zip(ch_names, ents2))
        results['uaci_percent_channels'] = dict(zip(ch_names, uacis))
        results['npcr_percent_channels'] = dict(zip(ch_names, npcrs))
        # also combined
        results['entropy_plain_avg'] = sum(ents1)/3
        results['entropy_cipher_avg'] = sum(ents2)/3
        results['uaci_percent_avg'] = sum(uacis)/3
        results['npcr_percent_avg'] = sum(npcrs)/3
        return results
    else:
        raise ValueError('Unsupported mode')


def print_metrics_table(metrics: dict, mode: str):
    """Print a compact table of Entropy, UACI (%), NPCR (%) per channel with averages."""
    print('\n' + '='*70)
    print('METRICS SUMMARY (Entropy | UACI (%) | NPCR (%))')
    print('='*70)
    # Header
    hdr = f"{'Channel':<8} | {'Entropy Plain':>14} | {'Entropy Cipher':>14} | {'UACI (%)':>9} | {'NPCR (%)':>9}"
    print(hdr)
    print('-'*70)

    if mode == 'L':
        ent_p = metrics.get('entropy_plain', 0.0)
        ent_c = metrics.get('entropy_cipher', 0.0)
        u = metrics.get('uaci_percent', 0.0)
        n = metrics.get('npcr_percent', 0.0)
        print(f"{'Gray':<8} | {ent_p:14.6f} | {ent_c:14.6f} | {u:9.4f} | {n:9.4f}")
    elif mode in ('RGB', 'RGBA'):
        e_plain = metrics.get('entropy_plain_channels', {})
        e_cipher = metrics.get('entropy_cipher_channels', {})
        u_ch = metrics.get('uaci_percent_channels', {})
        n_ch = metrics.get('npcr_percent_channels', {})
        for ch in ['R', 'G', 'B']:
            ep = e_plain.get(ch, 0.0)
            ec = e_cipher.get(ch, 0.0)
            uu = u_ch.get(ch, 0.0)
            nn = n_ch.get(ch, 0.0)
            print(f"{ch:<8} | {ep:14.6f} | {ec:14.6f} | {uu:9.4f} | {nn:9.4f}")
        print('-'*70)
        avg_ep = metrics.get('entropy_plain_avg', 0.0)
        avg_ec = metrics.get('entropy_cipher_avg', 0.0)
        avg_u = metrics.get('uaci_percent_avg', 0.0)
        avg_n = metrics.get('npcr_percent_avg', 0.0)
        print(f"{'AVG':<8} | {avg_ep:14.6f} | {avg_ec:14.6f} | {avg_u:9.4f} | {avg_n:9.4f}")
    else:
        print('Unsupported mode for metrics table')

    print('='*70 + '\n')

# ------------------------ Histogram plotting -------------------------------

def plot_and_save_histogram(img: Image.Image, title: str, path: str):
    if plt is None or np is None:
        # Save basic PIL histogram image (not plotted)
        hist = img.histogram()
        # Create simple grayscale bar image
        himg = Image.new('L', (256, 100), 255)
        maxv = max(hist) if hist else 1
        for i, v in enumerate(hist[:256]):
            h = int((v / maxv) * 100)
            for y in range(100 - h, 100):
                himg.putpixel((i, y), 0)
        himg.save(path)
        return path

    mode = img.mode
    plt.figure(figsize=(8, 3))
    if mode == 'L':
        arr = np.array(img)
        plt.hist(arr.flatten(), bins=256, color='black')
        plt.title(title)
    else:
        arr = np.array(img)
        colors = ('r', 'g', 'b')
        for i, col in enumerate(colors):
            plt.hist(arr[:, :, i].flatten(), bins=256, color=col, alpha=0.6, label=col.upper())
        plt.legend()
        plt.title(title)
    plt.tight_layout()
    plt.savefig(path)
    plt.close()
    return path

# ------------------------ Main workflows ----------------------------------

def choose_sbox_interactive():
    """Return (name, sbox) using precomputed variables so names match main_app."""
    print('\n' + '='*60)
    print('PILIH S-BOX UNTUK ENKRIPSI/DEKRIPSI GAMBAR')
    print('='*60)
    print('1. AES Standard S-box')
    print('2. K44 Proposed S-box')
    print('3. Custom S-box (Input Row 0)')
    print('-'*60)
    choice = input('Pilihan (1/2/3): ').strip()

    global sbox_custom

    if choice == '1':
        return 'AES STANDARD', sbox_aes
    elif choice == '2':
        return 'K44 PROPOSED', sbox_k44
    elif choice == '3':
        # Interactive custom matrix input (Row 0) — generate full affine matrix then S-box
        gf_local = GaloisFieldAES()
        while True:
            try:
                raw = input('Masukkan Row 0 (Hex/Int): ').strip()
                val = parse_number(raw)
                if not (0 <= val <= 255):
                    print('❌ Nilai harus antara 0-255')
                    continue
                mtx = generate_custom_matrix_from_row(val)
                generated = generate_full_sbox(gf_local, mtx)
                print(f"✓ Generated custom S-box from Row 0 = 0x{val:02X}")
                return f"CUSTOM (0x{val:02X})", generated
            except ValueError as e:
                print(f"❌ Input tidak valid: {e}")
    # Default
    return 'AES STANDARD', sbox_aes


def encrypt_image_file(path: str, sbox: list, key_str: str, show: bool = True):
    img = load_image(path)
    mode = img.mode
    base_name = os.path.splitext(os.path.basename(path))[0]
    # If RGBA, separate alpha and process RGB only
    alpha = None
    if mode == 'RGBA':
        r, g, b, a = img.split()
        img_proc = Image.merge('RGB', (r, g, b))
        alpha = a
    else:
        img_proc = img.convert('RGB') if mode == 'P' else img

    data = img_proc.tobytes()

    # Key: pad/truncate to 16 bytes, then repeat to data length for XOR stream
    base_key = key_to_16_bytes(key_str)
    key_bytes = (base_key * ((len(data) // len(base_key)) + 1))[:len(data)]

    cipher_bytes = encrypt_bytes_bytes(data, key_bytes, sbox)

    # Build cipher image
    out_img = Image.frombytes(img_proc.mode, img_proc.size, cipher_bytes)
    if alpha is not None:
        out_img = Image.merge('RGBA', (*out_img.split(), alpha))

    # Save images and histograms
    plain_path = save_image(img, base_name, 'plain')
    cipher_path = save_image(out_img, base_name, 'cipher')

    # Also save Base64 JSON payload so decryption can reconstruct dimensions/mode
    import json
    b64_payload = base64.b64encode(cipher_bytes).decode('utf-8')
    meta = {
        'width': img_proc.size[0],
        'height': img_proc.size[1],
        'mode': img_proc.mode,
        'data_b64': b64_payload
    }
    b64_path = os.path.join(OUTPUT_DIR, f'{base_name}_cipher_{int(time.time())}.b64')
    with open(b64_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f)

    hist_plain = os.path.join(OUTPUT_DIR, f'{base_name}_hist_plain_{int(time.time())}.png')
    hist_cipher = os.path.join(OUTPUT_DIR, f'{base_name}_hist_cipher_{int(time.time())}.png')
    plot_and_save_histogram(img_proc.convert('RGB') if img_proc.mode != 'L' else img_proc, 'Plain Image Histogram', hist_plain)
    plot_and_save_histogram(out_img.convert('RGB') if out_img.mode != 'L' else out_img, 'Cipher Image Histogram', hist_cipher)

    # Metrics
    metrics = per_channel_metrics(img_proc.convert(img_proc.mode), out_img.convert(img_proc.mode))

    # Print metrics table
    try:
        print_metrics_table(metrics, img_proc.mode)
    except Exception as e:
        print(f"⚠️ Failed printing metrics table: {e}")

    # Show images if desired (non-blocking)
    if show:
        try:
            import threading
            def _show_image_nonblocking(im, title=None):
                try:
                    im.show(title=title)
                except Exception:
                    pass
            threading.Thread(target=_show_image_nonblocking, args=(img, 'Plain Image'), daemon=True).start()
            threading.Thread(target=_show_image_nonblocking, args=(out_img, 'Cipher Image'), daemon=True).start()
        except Exception:
            pass

    return {
        'plain_path': plain_path,
        'cipher_path': cipher_path,
        'b64_path': b64_path,
        'b64_string_preview': b64_payload[:200] + ('...' if len(b64_payload) > 200 else ''),
        'hist_plain': hist_plain,
        'hist_cipher': hist_cipher,
        'metrics': metrics,
        'mode': img_proc.mode
    }


def decrypt_image_file(path_or_b64: str, sbox: list, key_str: str, show: bool = True):
    """Accept either path to an image file or a .b64 JSON payload file (or JSON string)."""
    import json

    # Resolve whether input is a file path
    if os.path.exists(path_or_b64) and path_or_b64.lower().endswith('.b64'):
        # Load JSON payload
        with open(path_or_b64, 'r', encoding='utf-8') as f:
            meta = json.load(f)
        width = int(meta['width']); height = int(meta['height']); mode = meta['mode']
        cipher_bytes = base64.b64decode(meta['data_b64'])
        img_proc = Image.frombytes(mode, (width, height), cipher_bytes)
        base_name = os.path.splitext(os.path.basename(path_or_b64))[0]
        alpha = None
    elif os.path.exists(path_or_b64):
        # It's an image file
        img = load_image(path_or_b64)
        mode = img.mode
        base_name = os.path.splitext(os.path.basename(path_or_b64))[0]
        alpha = None
        if mode == 'RGBA':
            r, g, b, a = img.split()
            img_proc = Image.merge('RGB', (r, g, b))
            alpha = a
        else:
            img_proc = img.convert('RGB') if mode == 'P' else img
        cipher_bytes = img_proc.tobytes()
    else:
        # Maybe the user pasted a JSON payload (string) directly
        try:
            meta = json.loads(path_or_b64)
            width = int(meta['width']); height = int(meta['height']); mode = meta['mode']
            cipher_bytes = base64.b64decode(meta['data_b64'])
            img_proc = Image.frombytes(mode, (width, height), cipher_bytes)
            base_name = 'pasted_cipher'
            alpha = None
        except Exception:
            raise ValueError("Input must be a path to a cipher image or a .b64 payload produced by this tool or a JSON payload string.")

    data = img_proc.tobytes()
    # Key: pad/truncate to 16 bytes and repeat
    base_key = key_to_16_bytes(key_str)
    key_bytes = (base_key * ((len(data) // len(base_key)) + 1))[:len(data)]

    inv_sbox = [0]*256
    for i, v in enumerate(sbox):
        inv_sbox[v] = i
    plain_bytes = decrypt_bytes_bytes(data, key_bytes, inv_sbox)

    out_img = Image.frombytes(img_proc.mode, img_proc.size, plain_bytes)
    if alpha is not None:
        out_img = Image.merge('RGBA', (*out_img.split(), alpha))

    plain_path = save_image(out_img, base_name, 'decrypted')
    hist_plain = os.path.join(OUTPUT_DIR, f'{base_name}_hist_decrypted_{int(time.time())}.png')
    plot_and_save_histogram(img_proc.convert('RGB') if img_proc.mode != 'L' else img_proc, 'Cipher Image Histogram', hist_plain)

    # Metrics
    metrics = per_channel_metrics(out_img.convert(out_img.mode), img_proc.convert(img_proc.mode))

    # Print metrics table
    try:
        print_metrics_table(metrics, out_img.mode)
    except Exception as e:
        print(f"⚠️ Failed printing metrics table: {e}")

    if show:
        try:
            import threading
            def _show_image_nonblocking(im, title=None):
                try:
                    im.show(title=title)
                except Exception:
                    pass
            # show cipher if available (may not exist when input was pasted .b64)
            try:
                threading.Thread(target=_show_image_nonblocking, args=(img, 'Cipher Image'), daemon=True).start()
            except Exception:
                pass
            threading.Thread(target=_show_image_nonblocking, args=(out_img, 'Decrypted Image'), daemon=True).start()
        except Exception:
            pass

    return {
        'decrypted_path': plain_path,
        'hist_decrypted': hist_plain,
        'metrics': metrics,
        'mode': out_img.mode
    }

# ------------------------ CLI ----------------------------------------------

def main():
    print('\n' + '='*70)
    print('IMAGE ENCRYPTION TOOL (S-Box + XOR Key)')
    print('='*70)

    while True:
        print('\nMenu:')
        print('1. Encrypt Image')
        print('2. Decrypt Image')
        print('3. Exit')
        c = input('Pilihan: ').strip()
        if c == '1':
            path = input('Path ke file gambar: ').strip()
            if not os.path.exists(path):
                print('❌ File tidak ditemukan')
                continue
            sname, sbox = choose_sbox_interactive()
            key = input('Masukkan Key (hex atau text). Key will be padded/truncated to 16 bytes: ').strip()
            res = encrypt_image_file(path, sbox, key, show=True)
            print('\n✅ Selesai. Files saved:', flush=True)
            print(f"Plain image: {res['plain_path']}")
            print(f"Cipher image: {res['cipher_path']}")
            print(f"Cipher payload (.b64 json): {res['b64_path']}")
            print(f"Cipher Base64 preview: {res['b64_string_preview']}")
            print(f"Histogram plain: {res['hist_plain']}")
            print(f"Histogram cipher: {res['hist_cipher']}")
            try:
                print_metrics_table(res['metrics'], res.get('mode', 'RGB'))
            except Exception as e:
                print('⚠️ Failed to render metrics table:', e)
        elif c == '2':
            path = input('Path ke file cipher image: ').strip()
            if not os.path.exists(path):
                print('❌ File tidak ditemukan')
                continue
            sname, sbox = choose_sbox_interactive()
            key = input('Masukkan Key (hex atau text): ').strip()
            res = decrypt_image_file(path, sbox, key, show=True)
            print('\n✅ Selesai. Files saved:', flush=True)
            print(f"Decrypted image: {res['decrypted_path']}")
            print(f"Histogram decrypted: {res['hist_decrypted']}")
            try:
                print_metrics_table(res['metrics'], res.get('mode', 'RGB'))
            except Exception as e:
                print('⚠️ Failed to render metrics table:', e)
        elif c == '3':
            break
        else:
            print('❌ Invalid')


if __name__ == '__main__':
    if plt is None or np is None:
        print('\n⚠️  NOTE: For full histogram plotting and numpy-based metrics install dependencies:')
        print('    pip install pillow matplotlib numpy')
    main()
