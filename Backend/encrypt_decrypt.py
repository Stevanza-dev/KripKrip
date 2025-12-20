import sys
import base64
from .core_logic import GaloisFieldAES, generate_full_sbox, MATRIX_AES, MATRIX_K44, CONST_C
from .main_app import generate_custom_matrix_from_row, parse_number

# ============================================================================
# LOGIKA ENKRIPSI & DEKRIPSI (DENGAN KEY & BASE64)
# ============================================================================

def expand_key(key_str, length):
    """
    Memperpanjang atau memotong key agar sesuai dengan panjang teks.
    Metode sederhana: Mengulang key (Repeating Key).
    """
    if not key_str:
        raise ValueError("Key tidak boleh kosong!")
    
    key_bytes = key_str.encode('utf-8')
    expanded_key = bytearray(length)
    
    for i in range(length):
        expanded_key[i] = key_bytes[i % len(key_bytes)]
        
    return expanded_key

def generate_inverse_sbox(sbox):
    """Membuat inverse S-box untuk dekripsi."""
    inv_sbox = [0] * 256
    for x in range(256):
        y = sbox[x]
        inv_sbox[y] = x
    return inv_sbox

def encrypt_with_key(plaintext, key, sbox):
    """
    Enkripsi: (Plaintext XOR Key) -> Substitusi S-box
    Output: String Base64
    """
    # 1. Persiapan Data
    pt_bytes = plaintext.encode('utf-8')
    key_bytes = expand_key(key, len(pt_bytes))
    encrypted_bytes = bytearray(len(pt_bytes))
    
    # 2. Proses Enkripsi Byte per Byte
    for i in range(len(pt_bytes)):
        # Langkah A: AddRoundKey (XOR dengan Key)
        xor_val = pt_bytes[i] ^ key_bytes[i]
        
        # Langkah B: SubBytes (Substitusi S-box)
        sbox_val = sbox[xor_val]
        
        encrypted_bytes[i] = sbox_val
        
    # 3. Encode ke Base64 agar mudah dibaca/disalin
    return base64.b64encode(encrypted_bytes).decode('utf-8')

def decrypt_with_key(ciphertext_base64, key, sbox):
    """
    Dekripsi: Decode Base64 -> Inverse S-box -> (Result XOR Key)
    Output: String Plaintext
    """
    try:
        # 1. Decode Base64 ke Bytes
        ct_bytes = base64.b64decode(ciphertext_base64)
        
        # 2. Persiapan Key & Inverse S-box
        key_bytes = expand_key(key, len(ct_bytes))
        inv_sbox = generate_inverse_sbox(sbox)
        decrypted_bytes = bytearray(len(ct_bytes))
        
        # 3. Proses Dekripsi Byte per Byte (Kebalikan Enkripsi)
        for i in range(len(ct_bytes)):
            # Langkah A: Inverse SubBytes (Balikkan S-box)
            inv_sub_val = inv_sbox[ct_bytes[i]]
            
            # Langkah B: AddRoundKey (XOR dengan Key lagi untuk membalikkan)
            original_val = inv_sub_val ^ key_bytes[i]
            
            decrypted_bytes[i] = original_val
            
        return decrypted_bytes.decode('utf-8')
        
    except Exception as e:
        return f"[Error: Dekripsi Gagal! Pastikan Key benar atau Ciphertext valid. Detail: {str(e)}]"

# ============================================================================
# MENU & INPUT (YANG SUDAH DIPERBARUI)
# ============================================================================

def get_sbox_choice():
    """Menu pemilihan S-box (Sama seperti sebelumnya)"""
    print("\n" + "="*60)
    print("PILIH S-BOX UNTUK ENKRIPSI/DEKRIPSI")
    print("="*60)
    print("1. AES Standard S-box")
    print("2. K44 Proposed S-box")
    print("3. Custom S-box (Input Row 0)")
    print("-"*60)
    
    choice = input("Pilihan (1/2/3): ").strip()
    gf = GaloisFieldAES()
    
    if choice == "1":
        return "AES STANDARD", generate_full_sbox(gf, MATRIX_AES)
    elif choice == "2":
        return "K44 PROPOSED", generate_full_sbox(gf, MATRIX_K44)
    elif choice == "3":
        while True:
            try:
                raw = input("Masukkan Row 0 (Hex/Int): ")
                val = parse_number(raw)
                if 0 <= val <= 255:
                    mtx = generate_custom_matrix_from_row(val)
                    return f"CUSTOM (0x{val:02X})", generate_full_sbox(gf, mtx)
                print("❌ Nilai harus 0-255")
            except ValueError:
                print("❌ Format salah")
    return "AES STANDARD", generate_full_sbox(gf, MATRIX_AES)

def encryption_menu(sbox_name, sbox):
    print("\n" + "="*60)
    print(f"ENKRIPSI TEKS (+KEY & BASE64) - {sbox_name}")
    print("="*60)
    
    plaintext = input("Masukkan Plaintext : ")
    key = input("Masukkan Key (Kunci): ")
    
    if not plaintext or not key:
        print("❌ Teks dan Key tidak boleh kosong!")
        return

    try:
        ciphertext = encrypt_with_key(plaintext, key, sbox)
        
        print("\n" + "-"*60)
        print("HASIL ENKRIPSI:")
        print("-"*60)
        print(f"Key        : {key}")
        print(f"Plaintext  : {plaintext}")
        print(f"Ciphertext : {ciphertext}")
        print("(Format Base64 - Bisa dicopy paste)")
        print("-"*60)
        
    except Exception as e:
        print(f"❌ Error: {e}")

def decryption_menu(sbox_name, sbox):
    print("\n" + "="*60)
    print(f"DEKRIPSI TEKS (+KEY & BASE64) - {sbox_name}")
    print("="*60)
    
    ciphertext = input("Masukkan Ciphertext (Base64): ")
    key = input("Masukkan Key (Kunci)        : ")
    
    if not ciphertext or not key:
        print("❌ Ciphertext dan Key tidak boleh kosong!")
        return

    result = decrypt_with_key(ciphertext, key, sbox)
    
    print("\n" + "-"*60)
    print("HASIL DEKRIPSI:")
    print("-"*60)
    print(f"Key        : {key}")
    print(f"Ciphertext : {ciphertext}")
    print(f"Plaintext  : {result}")
    print("-"*60)

# ============================================================================
# MAIN PROGRAM
# ============================================================================

def main():
    print("\n" + "="*70)
    print("SECURE MESSAGE TOOL (S-BOX + XOR KEY)")
    print("="*70)
    
    sbox_name, sbox = get_sbox_choice()
    print(f"\n✓ Menggunakan: {sbox_name}")
    
    while True:
        print("\n" + "="*60)
        print("MENU UTAMA")
        print("1. Enkripsi (Teks -> Base64)")
        print("2. Dekripsi (Base64 -> Teks)")
        print("3. Ganti S-box")
        print("4. Keluar")
        print("-"*60)
        
        choice = input("Pilihan: ").strip()
        
        if choice == "1":
            encryption_menu(sbox_name, sbox)
        elif choice == "2":
            decryption_menu(sbox_name, sbox)
        elif choice == "3":
            sbox_name, sbox = get_sbox_choice()
            print(f"\n✓ S-box diganti ke: {sbox_name}")
        elif choice == "4":
            print("\nBye!")
            break
        else:
            print("❌ Invalid")

if __name__ == "__main__":
    main()