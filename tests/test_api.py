import base64
import os
import json
from fastapi.testclient import TestClient
from Backend import api
from Backend import sbox_store

client = TestClient(api.app)


def test_sbox_save_list_get():
    name = 'testbox'
    sbox = list(range(256))
    # ensure cleanup
    path = os.path.join(os.path.dirname(sbox_store.__file__), 'custom_sboxes', f"{name}.json")
    if os.path.exists(path):
        os.remove(path)

    r = client.post('/sboxes', json={'name': name, 'sbox': sbox})
    assert r.status_code == 201
    rl = client.get('/sboxes')
    assert rl.status_code == 200
    assert name in rl.json().get('sboxes', [])
    rg = client.get(f'/sboxes/{name}')
    assert rg.status_code == 200
    assert rg.json()['name'] == name

    # cleanup
    if os.path.exists(path):
        os.remove(path)


def make_rgb_image_bytes(w=8, h=8):
    # simple image: each pixel is (x,y, (x+y) % 256)
    b = bytearray()
    for y in range(h):
        for x in range(w):
            b.extend([x % 256, y % 256, (x + y) % 256])
    return bytes(b)


def test_image_encrypt_decrypt_roundtrip():
    w, h = 8, 8
    raw = make_rgb_image_bytes(w, h)
    data_b64 = base64.b64encode(raw).decode('utf-8')
    payload = {
        'image_meta': {'width': w, 'height': h, 'mode': 'RGB', 'data_b64': data_b64},
        'key': 'mysecretkey12345'
    }

    r = client.post('/encrypt-image', json=payload)
    assert r.status_code == 200
    enc_meta = r.json()['image_meta']
    assert enc_meta['width'] == w
    assert enc_meta['height'] == h
    assert enc_meta['mode'] == 'RGB'

    # decrypt
    payload2 = {'image_meta': enc_meta, 'key': 'mysecretkey12345'}
    r2 = client.post('/decrypt-image', json=payload2)
    assert r2.status_code == 200
    dec_meta = r2.json()['image_meta']
    dec_bytes = base64.b64decode(dec_meta['data_b64'])
    assert dec_bytes == raw
