from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
import base64


class SBoxModel(BaseModel):
    name: str
    sbox: List[int] = Field(..., min_items=256, max_items=256)

    @validator('sbox')
    def validate_values(cls, v):
        if any((x < 0 or x > 255) for x in v):
            raise ValueError('All S-box values must be 0..255')
        if len(set(v)) != 256:
            raise ValueError('S-box must be bijective (unique values)')
        return v


class ListResponse(BaseModel):
    sboxes: List[str]


class SBoxResponse(BaseModel):
    name: str
    sbox: List[int]


class EncryptRequest(BaseModel):
    plaintext: str
    key: str
    sbox_type: Optional[str] = 'aes'
    sbox_name: Optional[str] = None
    custom_sbox: Optional[List[int]] = None


class EncryptResponse(BaseModel):
    cipher_base64: str


class DecryptRequest(BaseModel):
    cipher_base64: str
    key: str
    sbox_type: Optional[str] = 'aes'
    sbox_name: Optional[str] = None
    custom_sbox: Optional[List[int]] = None


class ImageMeta(BaseModel):
    width: int
    height: int
    mode: str
    data_b64: str

    @validator('mode')
    def mode_allowed(cls, v):
        if v not in ('RGB', 'L', 'RGBA'):
            raise ValueError('mode must be RGB, L, or RGBA')
        return v


class ImageEncryptRequest(BaseModel):
    image_meta: ImageMeta
    key: str
    sbox_type: Optional[str] = 'aes'
    sbox_name: Optional[str] = None
    custom_sbox: Optional[List[int]] = None


class ImageEncryptResponse(BaseModel):
    image_meta: ImageMeta


class GenerateSBoxRequest(BaseModel):
    matrix_type: str = 'aes'
    custom_matrix: Optional[List[int]] = None
    custom_row0: Optional[int] = None


class GenerateSBoxResponse(BaseModel):
    sbox: List[int]
    matrix: List[int]
    matrix_type: str
    is_valid: bool


class AnalyzeSBoxRequest(BaseModel):
    sbox: List[int]


class AnalyzeSBoxResponse(BaseModel):
    metrics: Dict[str, Any]
    ideal_values: Dict[str, Any]


class CompareSBoxRequest(BaseModel):
    sbox1: List[int]
    sbox2: List[int]
    name1: Optional[str] = "S-box 1"
    name2: Optional[str] = "S-box 2"


class CompareSBoxResponse(BaseModel):
    sbox1_name: str
    sbox2_name: str
    sbox1_metrics: Dict[str, Any]
    sbox2_metrics: Dict[str, Any]
    winner: Dict[str, str]


class Metrics(BaseModel):
    name: str
    sbox: List[int]
    metrics: Dict[str, Any]


class StandardSBoxesResponse(BaseModel):
    aes: Metrics
    k44: Metrics
    ideal_values: Dict[str, Any]


class MultiCompareRequest(BaseModel):
    custom_sbox: Optional[List[int]] = None
    custom_name: Optional[str] = "Custom S-box"


class MultiCompareResponse(BaseModel):
    sboxes: List[Metrics]
    ideal_values: Dict[str, Any]
    winners: Dict[str, str]  # metric_name -> sbox_name
