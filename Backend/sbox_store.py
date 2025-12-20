import os
import json
from typing import List

STORAGE_DIR = os.path.join(os.path.dirname(__file__), 'custom_sboxes')
os.makedirs(STORAGE_DIR, exist_ok=True)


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
    path = os.path.join(STORAGE_DIR, f"{name}.json")
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'name': name, 'sbox': sbox}, f)
    return path


def load_sbox(name: str):
    path = os.path.join(STORAGE_DIR, f"{name}.json")
    if not os.path.exists(path):
        raise FileNotFoundError(name)
    with open(path, 'r', encoding='utf-8') as f:
        j = json.load(f)
    return j['sbox']


def list_sboxes():
    files = [f for f in os.listdir(STORAGE_DIR) if f.endswith('.json')]
    return [os.path.splitext(f)[0] for f in files]
