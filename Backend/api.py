import os
import base64
import json
from fastapi import FastAPI, HTTPException, APIRouter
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
    ImageEncryptRequest, ImageEncryptResponse, ImageMeta,
    GenerateSBoxRequest, GenerateSBoxResponse,
    AnalyzeSBoxRequest, AnalyzeSBoxResponse,
    CompareSBoxRequest, CompareSBoxResponse
)
from . import sbox_store


app = FastAPI(title='KripKrip API')
router = APIRouter()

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

@router.post('/sboxes', status_code=201)
def post_sbox(payload: SBoxModel):
    try:
        path = sbox_store.save_sbox(payload.name, payload.sbox)
        return JSONResponse(status_code=201, content={'saved': payload.name, 'path': path})
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get('/sboxes', response_model=ListResponse)
def get_sboxes():
    return {'sboxes': sbox_store.list_sboxes()}


@router.get('/sboxes/{name}', response_model=SBoxResponse)
def get_sbox(name: str):
    # Check built-in cache first
    name_lower = name.lower()
    if name_lower in ('aes', 'k44'):
        return {'name': name.upper(), 'sbox': _sbox_cache[name_lower]}
        
    try:
        sbox = sbox_store.load_sbox(name)
        return {'name': name, 'sbox': sbox}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail='Not found')


@router.delete('/sboxes/{name}', status_code=204)
def delete_sbox_endpoint(name: str):
    try:
        sbox_store.delete_sbox(name)
        return
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail='S-box not found')
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.post('/encrypt', response_model=EncryptResponse)
def encrypt_text(req: EncryptRequest):
    sbox = resolve_sbox(req.sbox_type, req.sbox_name, req.custom_sbox)
    data = req.plaintext.encode('utf-8')
    key = key_to_16_bytes(req.key)
    key_bytes = (key * ((len(data) // len(key)) + 1))[:len(data)]
    c = encrypt_bytes_bytes(data, key_bytes, sbox)
    return {'cipher_base64': base64.b64encode(c).decode('utf-8')}


@router.post('/decrypt', response_model=EncryptResponse)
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


@router.post('/encrypt-image', response_model=ImageEncryptResponse)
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


@router.post('/decrypt-image', response_model=ImageEncryptResponse)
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


@router.post('/generate-sbox', response_model=GenerateSBoxResponse)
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


@router.post('/analyze-sbox', response_model=AnalyzeSBoxResponse)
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


@router.post('/compare-sbox', response_model=CompareSBoxResponse)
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


# New Multi-Way Benchmark Endpoint
from .schemas import BenchmarkRequest, BenchmarkResponse

@router.post('/benchmark', response_model=BenchmarkResponse)
def benchmark_endpoint(req: BenchmarkRequest):
    """Benchmark AES vs K44 vs Optional Custom"""
    try:
        results = []
        
        # 1. AES
        aes_sbox = _sbox_cache['aes']
        aes_metrics = analyze_sbox_complete(aes_sbox)
        results.append({'name': 'AES STANDARD', 'metrics': aes_metrics})
        
        # 2. K44
        k44_sbox = _sbox_cache['k44']
        k44_metrics = analyze_sbox_complete(k44_sbox)
        results.append({'name': 'K44 PROPOSED', 'metrics': k44_metrics})
        
        # 3. Custom (if requested)
        if req.include_custom and req.custom_sbox:
            if len(req.custom_sbox) != 256:
                raise HTTPException(status_code=400, detail='Custom S-box invalid length')
            custom_metrics = analyze_sbox_complete(req.custom_sbox)
            results.append({'name': req.custom_name, 'metrics': custom_metrics})
            
        # Determine Winners (N-way)
        winners = {}
        # We assume all results have same metric keys
        metric_keys = results[0]['metrics'].keys()
        
        higher_better = ['nonlinearity', 'bic_nl', 'algebraic_degree', 'correlation_immunity']
        closer_to_half = ['sac', 'bic_sac']
        lower_better = ['lap', 'dap', 'differential_uniformity', 'transparency_order']

        for m in metric_keys:
            # Find best among all results
            best_val = None
            best_name = "tie"
            
            # Extract values for this metric
            candidates = []
            for r in results:
                candidates.append((r['name'], r['metrics'][m]))
            
            # Sort/Find max/min
            if m in higher_better:
                # Max is better
                candidates.sort(key=lambda x: x[1], reverse=True)
                # Check for tie
                if len(candidates) > 1 and candidates[0][1] == candidates[1][1]:
                     winners[m] = 'tie'
                else:
                     winners[m] = candidates[0][0]
                     
            elif m in lower_better:
                # Min is better
                candidates.sort(key=lambda x: x[1])
                if len(candidates) > 1 and candidates[0][1] == candidates[1][1]:
                     winners[m] = 'tie'
                else:
                     winners[m] = candidates[0][0]
            
            elif m in closer_to_half:
                # Closer to 0.5 is better
                candidates.sort(key=lambda x: abs(x[1] - 0.5))
                if len(candidates) > 1 and abs(candidates[0][1] - 0.5) == abs(candidates[1][1] - 0.5):
                     winners[m] = 'tie'
                else:
                     winners[m] = candidates[0][0]
            else:
                winners[m] = '-'

        return BenchmarkResponse(
            sboxes=results,
            winners=winners,
            ideal_values=get_ideal_values()
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


app.include_router(router)
app.include_router(router, prefix="/api")