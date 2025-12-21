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
    CompareSBoxRequest, CompareSBoxResponse,
    StandardSBoxesResponse, Metrics,
    MultiCompareRequest, MultiCompareResponse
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

# HARDCODED CONSTANTS TO ELIMINATE STARTUP LATENCY
AES_SBOX = [99, 124, 119, 123, 242, 107, 111, 197, 48, 1, 103, 43, 254, 215, 171, 118, 202, 130, 201, 125, 250, 89, 71, 240, 173, 212, 162, 175, 156, 164, 114, 192, 183, 253, 147, 38, 54, 63, 247, 204, 52, 165, 229, 241, 113, 216, 49, 21, 4, 199, 35, 195, 24, 150, 5, 154, 7, 18, 128, 226, 235, 39, 178, 117, 9, 131, 44, 26, 27, 110, 90, 160, 82, 59, 214, 179, 41, 227, 47, 132, 83, 209, 0, 237, 32, 252, 177, 91, 106, 203, 190, 57, 74, 76, 88, 207, 208, 239, 170, 251, 67, 77, 51, 133, 69, 249, 2, 127, 80, 60, 159, 168, 81, 163, 64, 143, 146, 157, 56, 245, 188, 182, 218, 33, 16, 255, 243, 210, 205, 12, 19, 236, 95, 151, 68, 23, 196, 167, 126, 61, 100, 93, 25, 115, 96, 129, 79, 220, 34, 42, 144, 136, 70, 238, 184, 20, 222, 94, 11, 219, 224, 50, 58, 10, 73, 6, 36, 92, 194, 211, 172, 98, 145, 149, 228, 121, 231, 200, 55, 109, 141, 213, 78, 169, 108, 86, 244, 234, 101, 122, 174, 8, 186, 120, 37, 46, 28, 166, 180, 198, 232, 221, 116, 31, 75, 189, 139, 138, 112, 62, 181, 102, 72, 3, 246, 14, 97, 53, 87, 185, 134, 193, 29, 158, 225, 248, 152, 17, 105, 217, 142, 148, 155, 30, 135, 233, 206, 85, 40, 223, 140, 161, 137, 13, 191, 230, 66, 104, 65, 153, 45, 15, 176, 84, 187, 22]
K44_SBOX = [99, 52, 165, 33, 134, 224, 231, 178, 192, 253, 100, 144, 2, 125, 168, 185, 36, 215, 54, 40, 5, 207, 132, 136, 161, 111, 55, 175, 156, 62, 190, 169, 237, 16, 10, 8, 201, 86, 157, 45, 199, 34, 82, 148, 172, 235, 220, 59, 230, 188, 19, 187, 163, 17, 250, 149, 244, 46, 217, 71, 216, 20, 246, 171, 126, 203, 133, 173, 177, 251, 221, 57, 94, 81, 97, 234, 158, 91, 151, 222, 66, 116, 225, 209, 1, 12, 228, 193, 252, 56, 114, 95, 28, 21, 211, 63, 104, 223, 180, 25, 131, 9, 210, 194, 138, 23, 239, 38, 80, 68, 142, 186, 76, 43, 145, 79, 22, 128, 67, 147, 124, 241, 229, 29, 32, 30, 154, 102, 49, 101, 50, 205, 198, 13, 150, 53, 174, 44, 58, 88, 118, 200, 191, 162, 113, 197, 7, 236, 15, 140, 24, 90, 152, 195, 123, 39, 226, 218, 112, 249, 73, 206, 77, 108, 14, 232, 6, 212, 167, 122, 189, 127, 4, 3, 78, 47, 92, 42, 213, 233, 65, 115, 27, 166, 245, 89, 143, 196, 106, 61, 179, 98, 117, 51, 26, 139, 164, 48, 255, 160, 202, 240, 183, 182, 0, 96, 72, 84, 176, 74, 227, 120, 18, 243, 129, 107, 109, 219, 69, 103, 208, 181, 184, 146, 85, 11, 155, 60, 238, 247, 83, 31, 137, 170, 204, 214, 35, 75, 130, 254, 93, 37, 70, 121, 110, 64, 159, 242, 141, 135, 153, 119, 248, 87, 105, 41]

AES_METRICS = {"nonlinearity": 112.0, "sac": 0.5048828125, "bic_nl": 112.0, "bic_sac": 0.5046037946428571, "lap": 0.0625, "dap": 0.015625, "differential_uniformity": 4, "algebraic_degree": 7, "transparency_order": 32.0, "correlation_immunity": 0}
K44_METRICS = {"nonlinearity": 112.0, "sac": 0.500732421875, "bic_nl": 112.0, "bic_sac": 0.5023716517857143, "lap": 0.0625, "dap": 0.015625, "differential_uniformity": 4, "algebraic_degree": 7, "transparency_order": 32.0, "correlation_immunity": 0}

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
    elif st == 'aes':
        return AES_SBOX
    elif st == 'k44':
        return K44_SBOX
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


    return 'tie'


def determine_winner_multi(metric_name: str, candidates: List[dict]):
    """
    candidates: list of dict {'name': str, 'value': val}
    Returns name of winner or 'tie'
    """
    higher_better = ['nonlinearity', 'bic_nl', 'algebraic_degree', 'correlation_immunity']
    closer_to_half = ['sac', 'bic_sac']
    lower_better = ['lap', 'dap', 'differential_uniformity', 'transparency_order']
    
    # Sort candidates
    if metric_name in higher_better:
        best_val = max(c['value'] for c in candidates)
        winners = [c['name'] for c in candidates if c['value'] == best_val]
    elif metric_name in closer_to_half:
        # Find min diff from 0.5
        best_diff = min(abs(c['value'] - 0.5) for c in candidates)
        winners = [c['name'] for c in candidates if abs(abs(c['value'] - 0.5) - best_diff) < 1e-9]
    elif metric_name in lower_better:
        best_val = min(c['value'] for c in candidates)
        winners = [c['name'] for c in candidates if c['value'] == best_val]
    else:

        return 'tie'
        
    return winners[0] if len(winners) == 1 else 'tie'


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


@router.get('/standard-sboxes', response_model=StandardSBoxesResponse)
def get_standard_sboxes():
    """Get standard AES and K44 S-boxes with their metrics"""
    try:
        return StandardSBoxesResponse(
            aes=Metrics(name="AES Standard", sbox=AES_SBOX, metrics=AES_METRICS),
            k44=Metrics(name="K44 Proposed", sbox=K44_SBOX, metrics=K44_METRICS),
            ideal_values=get_ideal_values()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post('/compare-multi', response_model=MultiCompareResponse)
def compare_multi_sbox_endpoint(req: MultiCompareRequest):
    """Compare AES, K44, and optionally Custom S-box"""
    
    # 1. AES (Hardcoded)
    aes_metrics = AES_METRICS
    aes_sbox = AES_SBOX
    
    # 2. K44 (Hardcoded)
    k44_metrics = K44_METRICS
    k44_sbox = K44_SBOX
    
    sboxes = [
        Metrics(name="AES Standard", sbox=aes_sbox, metrics=aes_metrics),
        Metrics(name="K44 Proposed", sbox=k44_sbox, metrics=k44_metrics)
    ]

    # 3. Custom (Optional)
    if req.custom_sbox and len(req.custom_sbox) == 256:
        try:
            custom_metrics = analyze_sbox_complete(req.custom_sbox)
            sboxes.append(Metrics(name=req.custom_name, sbox=req.custom_sbox, metrics=custom_metrics))
        except Exception as e:
             raise HTTPException(status_code=500, detail=str(e))
    elif req.custom_sbox and len(req.custom_sbox) != 256:
         raise HTTPException(status_code=400, detail='Custom S-box harus 256 nilai')
        
    try:
        # Determine winners
        winners = {}
        metric_keys = aes_metrics.keys()
        
        for key in metric_keys:
            candidates = [
                {'name': s.name, 'value': s.metrics[key]} for s in sboxes
            ]
            winners[key] = determine_winner_multi(key, candidates)
            
        return MultiCompareResponse(
            sboxes=sboxes,
            ideal_values=get_ideal_values(),
            winners=winners
        )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        
        # Determine winners
        winners = {}
        metric_keys = aes_metrics.keys()
        
        for key in metric_keys:
            candidates = [
                {'name': s.name, 'value': s.metrics[key]} for s in sboxes
            ]
            winners[key] = determine_winner_multi(key, candidates)
            
        return MultiCompareResponse(
            sboxes=sboxes,
            ideal_values=get_ideal_values(),
            winners=winners
        )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


app.include_router(router)
app.include_router(router, prefix="/api")