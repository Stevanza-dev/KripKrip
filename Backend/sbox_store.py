import os
import json
import tempfile
from typing import List

# Determine valid storage directory
# Try to use local directory first, if not writable, fallback to temp directory
BASE_DIR = os.path.join(os.path.dirname(__file__), 'custom_sboxes')
TEMP_DIR = os.path.join(tempfile.gettempdir(), 'kripkrip_sboxes')

try:
    os.makedirs(BASE_DIR, exist_ok=True)
    # Check if writable by trying to create a dummy file
    test_file = os.path.join(BASE_DIR, '.test')
    with open(test_file, 'w') as f:
        f.write('test')
    os.remove(test_file)
    STORAGE_DIR = BASE_DIR
    READ_ONLY = False
except (OSError, PermissionError):
    # Fallback to temp dir (Vercel compatible)
    os.makedirs(TEMP_DIR, exist_ok=True)
    STORAGE_DIR = TEMP_DIR
    READ_ONLY = True


def validate_sbox(sbox: List[int]) -> bool:
    """Validate a S-box: length 256, values 0..255 and bijective."""
    if not isinstance(sbox, list):
        return False
    if len(sbox) != 256:
        return False
    try:
        ints = [int(x) for x in sbox]
    except Exception:
        return False
    if any(x < 0 or x > 255 for x in ints):
        return False
    if len(set(ints)) != 256:
        return False
    return True


def save_sbox(name: str, sbox: List[int]):
    if not validate_sbox(sbox):
        raise ValueError('Invalid S-box')
    
    # Always save to STORAGE_DIR (which might be /tmp)
    path = os.path.join(STORAGE_DIR, f"{name}.json")
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'name': name, 'sbox': sbox}, f)
    return path


def load_sbox(name: str):
    # Try STORAGE_DIR first
    path = os.path.join(STORAGE_DIR, f"{name}.json")
    if not os.path.exists(path):
        # If running in read-only mode (Vercel), also check the read-only BASE_DIR
        # just in case valid files were deployed there
        if READ_ONLY:
            fallback_path = os.path.join(BASE_DIR, f"{name}.json")
            if os.path.exists(fallback_path):
                path = fallback_path
            else:
                raise FileNotFoundError(name)
        else:
            raise FileNotFoundError(name)
            
    with open(path, 'r', encoding='utf-8') as f:
        j = json.load(f)
    return j['sbox']


def list_sboxes():
    sboxes = set()
    
    # List from STORAGE_DIR
    if os.path.exists(STORAGE_DIR):
        for f in os.listdir(STORAGE_DIR):
            if f.endswith('.json'):
                sboxes.add(os.path.splitext(f)[0])
                
    # If distinct, also list from BASE_DIR
    if READ_ONLY and os.path.exists(BASE_DIR):
        for f in os.listdir(BASE_DIR):
            if f.endswith('.json'):
                sboxes.add(os.path.splitext(f)[0])
                
    return list(sboxes)

def delete_sbox(name: str):
    # Try STORAGE_DIR first
    path = os.path.join(STORAGE_DIR, f"{name}.json")
    if os.path.exists(path):
        os.remove(path)
        return True
    
    # Check if it exists in BASE_DIR but we can't delete it (read-only case)
    if READ_ONLY:
        fallback_path = os.path.join(BASE_DIR, f"{name}.json")
        if os.path.exists(fallback_path):
             # Cannot delete from read-only base dir
            raise PermissionError("Cannot delete default S-boxes in read-only mode")
            
    raise FileNotFoundError(f"S-box '{name}' not found")
