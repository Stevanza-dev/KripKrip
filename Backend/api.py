import os
import base64
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional

from .core_logic import GaloisFieldAES, generate_full_sbox, MATRIX_AES, MATRIX_K44
from .image_encrypt_tool import encrypt_bytes_bytes, decrypt_bytes_bytes, key_to_16_bytes
from .schemas import (
    SBoxModel, ListResponse, SBoxResponse,
    EncryptRequest, EncryptResponse, DecryptRequest,
    ImageEncryptRequest, ImageEncryptResponse, ImageMeta
)
from . import sbox_store


app = FastAPI(title='KripKrip API')

# CORS
origins = os.environ.get('ALLOWED_ORIGINS', '*')
if origins == '*':
    allow_origins = ['*']
else:
    allow_origins = [o.strip() for o in origins.split(',') if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*']
)


# Utilities
_gf = GaloisFieldAES()
_sbox_cache = {
    'aes': generate_full_sbox(_gf, MATRIX_AES),
    'k44': generate_full_sbox(_gf, MATRIX_K44)
}


def resolve_sbox(sbox_type: Optional[str], sbox_name: Optional[str], custom_sbox: Optional[list]):
    st = (sbox_type or 'aes').lower()
    if st == 'custom':
        if custom_sbox:
            if not sbox_store.validate_sbox(custom_sbox):
                raise HTTPException(status_code=400, detail='Invalid custom_sbox')
            return custom_sbox
        if sbox_name:
            try:
                return sbox_store.load_sbox(sbox_name)
            except FileNotFoundError:
                raise HTTPException(status_code=404, detail='S-box not found')
        raise HTTPException(status_code=400, detail='custom_sbox or sbox_name required for custom type')
    elif st in ('aes', 'k44'):
        return _sbox_cache.get(st)
    else:
        raise HTTPException(status_code=400, detail='Unknown sbox_type')


# Endpoints
@app.post('/sboxes', status_code=201)
def post_sbox(payload: SBoxModel):
    try:
        path = sbox_store.save_sbox(payload.name, payload.sbox)
        return JSONResponse(status_code=201, content={'saved': payload.name, 'path': path})
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get('/sboxes', response_model=ListResponse)
def get_sboxes():
    return {'sboxes': sbox_store.list_sboxes()}


@app.get('/sboxes/{name}', response_model=SBoxResponse)
def get_sbox(name: str):
    try:
        sbox = sbox_store.load_sbox(name)
        return {'name': name, 'sbox': sbox}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail='Not found')


@app.post('/encrypt', response_model=EncryptResponse)
def encrypt_text(req: EncryptRequest):
    sbox = resolve_sbox(req.sbox_type, req.sbox_name, req.custom_sbox)
    data = req.plaintext.encode('utf-8')
    key = key_to_16_bytes(req.key)
    key_bytes = (key * ((len(data) // len(key)) + 1))[:len(data)]
    c = encrypt_bytes_bytes(data, key_bytes, sbox)
    return {'cipher_base64': base64.b64encode(c).decode('utf-8')}


@app.post('/decrypt', response_model=EncryptResponse)
def decrypt_text(req: DecryptRequest):
    sbox = resolve_sbox(req.sbox_type, req.sbox_name, req.custom_sbox)
    try:
        data = base64.b64decode(req.cipher_base64)
    except Exception:
        raise HTTPException(status_code=400, detail='Invalid base64')
    key = key_to_16_bytes(req.key)
    key_bytes = (key * ((len(data) // len(key)) + 1))[:len(data)]
    inv = [0]*256
    for i, v in enumerate(sbox):
        inv[v] = i
    p = decrypt_bytes_bytes(data, key_bytes, inv)
    try:
        return {'cipher_base64': p.decode('utf-8')}
    except Exception:
        # If binary, return base64 to avoid corruption
        return {'cipher_base64': base64.b64encode(p).decode('utf-8')}


@app.post('/encrypt-image', response_model=ImageEncryptResponse)
def encrypt_image(req: ImageEncryptRequest):
    sbox = resolve_sbox(req.sbox_type, req.sbox_name, req.custom_sbox)
    imeta = req.image_meta
    try:
        b = base64.b64decode(imeta.data_b64)
    except Exception:
        raise HTTPException(status_code=400, detail='Invalid base64')
    key = key_to_16_bytes(req.key)
    key_bytes = (key * ((len(b) // len(key)) + 1))[:len(b)]
    c = encrypt_bytes_bytes(b, key_bytes, sbox)
    imeta_out = ImageMeta(width=imeta.width, height=imeta.height, mode=imeta.mode, data_b64=base64.b64encode(c).decode('utf-8'))
    return {'image_meta': imeta_out}


@app.post('/decrypt-image', response_model=ImageEncryptResponse)
def decrypt_image(req: ImageEncryptRequest):
    sbox = resolve_sbox(req.sbox_type, req.sbox_name, req.custom_sbox)
    imeta = req.image_meta
    try:
        b = base64.b64decode(imeta.data_b64)
    except Exception:
        raise HTTPException(status_code=400, detail='Invalid base64')
    key = key_to_16_bytes(req.key)
    key_bytes = (key * ((len(b) // len(key)) + 1))[:len(b)]
    inv = [0]*256
    for i, v in enumerate(sbox):
        inv[v] = i
    p = decrypt_bytes_bytes(b, key_bytes, inv)
    imeta_out = ImageMeta(width=imeta.width, height=imeta.height, mode=imeta.mode, data_b64=base64.b64encode(p).decode('utf-8'))
    return {'image_meta': imeta_out}
