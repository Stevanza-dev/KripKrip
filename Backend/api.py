import os
import base64
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional, List, Dict
from pydantic import BaseModel

from .core_logic import GaloisFieldAES, generate_full_sbox, check_bijective, MATRIX_AES, MATRIX_K44
from .main_app import (
    generate_custom_matrix_from_row,
    is_gf2_matrix_invertible,
    calc_nl, calc_sac, calc_bic, calc_lat_dap_du,
    calc_ad, calc_to, calc_ci
)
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


# ============================================================================
# EXISTING ENDPOINTS (Text/Image Encryption)
# ============================================================================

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


# ============================================================================
# NEW: S-BOX GENERATOR ENDPOINTS
# ============================================================================

# Schemas for S-box Generator
class GenerateSBoxRequest(BaseModel):
    matrix_type: str  # 'aes', 'k44', or 'custom'
    custom_matrix: Optional[List[int]] = None  # 8 integers
    custom_row0: Optional[int] = None  # Alternative: hanya row 0

class GenerateSBoxResponse(BaseModel):
    sbox: List[int]
    matrix: List[int]
    matrix_type: str
    is_valid: bool

class AnalyzeSBoxRequest(BaseModel):
    sbox: List[int]

class AnalyzeSBoxResponse(BaseModel):
    metrics: Dict
    ideal_values: Dict

class CompareSBoxRequest(BaseModel):
    sbox1: List[int]
    sbox2: List[int]
    name1: Optional[str] = "S-box 1"
    name2: Optional[str] = "S-box 2"

class CompareSBoxResponse(BaseModel):
    sbox1_name: str
    sbox2_name: str
    sbox1_metrics: Dict
    sbox2_metrics: Dict
    winner: Dict[str, str]


def analyze_sbox_complete(sbox):
    """Run all 10 metrics analysis"""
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


def get_ideal_values():
    return {
        'nonlinearity': '112',
        'sac': '0.5',
        'bic_nl': '112',
        'bic_sac': '0.5',
        'lap': '0.0625',
        'dap': '0.01563',
        'differential_uniformity': '4',
        'algebraic_degree': '7',
        'transparency_order': 'Lower is better',
        'correlation_immunity': 'Higher is better'
    }


def determine_winner(metric_name, val1, val2, name1, name2):
    """Determine winner for a metric"""
    higher_better = ['nonlinearity', 'bic_nl', 'algebraic_degree', 'correlation_immunity']
    closer_to_half = ['sac', 'bic_sac']
    lower_better = ['lap', 'dap', 'differential_uniformity', 'transparency_order']
    
    if val1 == val2:
        return 'tie'
    
    if metric_name in higher_better:
        return name1 if val1 > val2 else name2
    elif metric_name in closer_to_half:
        diff1 = abs(val1 - 0.5)
        diff2 = abs(val2 - 0.5)
        return name1 if diff1 < diff2 else name2
    elif metric_name in lower_better:
        return name1 if val1 < val2 else name2
    
    return 'tie'


@app.post('/generate-sbox', response_model=GenerateSBoxResponse)
def generate_sbox_endpoint(req: GenerateSBoxRequest):
    """Generate S-box from matrix"""
    try:
        # Select matrix
        if req.matrix_type == 'aes':
            matrix = list(MATRIX_AES)
        elif req.matrix_type == 'k44':
            matrix = list(MATRIX_K44)
        elif req.matrix_type == 'custom':
            if req.custom_matrix:
                if len(req.custom_matrix) != 8:
                    raise HTTPException(status_code=400, detail='Custom matrix harus 8 integers')
                matrix = req.custom_matrix
            elif req.custom_row0 is not None:
                if not (0 <= req.custom_row0 <= 255):
                    raise HTTPException(status_code=400, detail='Row 0 harus 0-255')
                matrix = generate_custom_matrix_from_row(req.custom_row0)
            else:
                raise HTTPException(status_code=400, detail='Berikan custom_matrix atau custom_row0')
        else:
            raise HTTPException(status_code=400, detail='matrix_type harus aes/k44/custom')
        
        # Generate S-box
        gf = GaloisFieldAES()
        sbox = generate_full_sbox(gf, matrix)
        
        # Validate
        is_valid = check_bijective(sbox) and is_gf2_matrix_invertible(matrix)
        
        return GenerateSBoxResponse(
            sbox=sbox,
            matrix=matrix,
            matrix_type=req.matrix_type,
            is_valid=is_valid
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/analyze-sbox', response_model=AnalyzeSBoxResponse)
def analyze_sbox_endpoint(req: AnalyzeSBoxRequest):
    """Analyze S-box with 10 cryptographic metrics"""
    if len(req.sbox) != 256:
        raise HTTPException(status_code=400, detail='S-box harus 256 nilai')
    
    try:
        metrics = analyze_sbox_complete(req.sbox)
        ideal_values = get_ideal_values()
        
        return AnalyzeSBoxResponse(
            metrics=metrics,
            ideal_values=ideal_values
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/compare-sbox', response_model=CompareSBoxResponse)
def compare_sbox_endpoint(req: CompareSBoxRequest):
    """Compare two S-boxes"""
    if len(req.sbox1) != 256 or len(req.sbox2) != 256:
        raise HTTPException(status_code=400, detail='Kedua S-box harus 256 nilai')
    
    try:
        # Analyze both
        metrics1 = analyze_sbox_complete(req.sbox1)
        metrics2 = analyze_sbox_complete(req.sbox2)
        
        # Determine winners
        winner = {}
        for metric_name in metrics1.keys():
            winner[metric_name] = determine_winner(
                metric_name,
                metrics1[metric_name],
                metrics2[metric_name],
                req.name1,
                req.name2
            )
        
        return CompareSBoxResponse(
            sbox1_name=req.name1,
            sbox2_name=req.name2,
            sbox1_metrics=metrics1,
            sbox2_metrics=metrics2,
            winner=winner
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))