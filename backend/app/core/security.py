"""Cryptographic, JWT verification, and invitation token utilities."""

import hashlib
import hmac
import secrets
from functools import lru_cache
from typing import Any

import jwt
from jwt import InvalidTokenError, PyJWKClient

from app.core.config import PLACEHOLDER_VALUES, Settings

ALLOWED_JWT_ALGORITHMS = {"HS256", "RS256", "ES256"}


@lru_cache(maxsize=8)
def get_jwk_client(jwks_url: str) -> PyJWKClient:
    """Return a cached PyJWKClient instance for a Supabase JWKS endpoint."""
    return PyJWKClient(jwks_url, cache_jwk_set=True, lifespan=300)


class JWTVerificationError(Exception):
    """Raised when a bearer token fails signature, expiry, or claim checks."""


def hash_token(raw_token: str) -> str:
    """Return deterministic SHA-256 hex digest for storing opaque invitation tokens."""
    if not raw_token:
        raise ValueError("Token must not be empty.")
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_invite_token() -> tuple[str, str]:
    """Generate a URL-safe invitation token and its SHA-256 hash."""
    raw_token = secrets.token_urlsafe(32)
    return raw_token, hash_token(raw_token)


def verify_token_hash(raw_token: str, expected_hash: str) -> bool:
    """Constant-time verification of a raw invitation token against a stored SHA-256 hash."""
    if not raw_token or not expected_hash:
        return False
    actual_hash = hash_token(raw_token)
    return hmac.compare_digest(actual_hash, expected_hash)


def verify_supabase_jwt(
    token: str,
    settings: Settings,
    jwk_client: PyJWKClient | None = None,
) -> dict[str, Any]:
    """Verify a Supabase JWT access token (HS256 or JWKS RS256/ES256) and return claims."""
    if not token or not token.strip():
        raise JWTVerificationError("Missing authentication token.")

    try:
        header = jwt.get_unverified_header(token)
    except InvalidTokenError as exc:
        raise JWTVerificationError("Malformed authentication token header.") from exc

    alg = header.get("alg")
    if alg not in ALLOWED_JWT_ALGORITHMS:
        raise JWTVerificationError("Unsupported token signing algorithm.")

    if alg == "HS256":
        secret = settings.supabase_jwt_secret
        if secret in PLACEHOLDER_VALUES or len(secret) < 16:
            raise JWTVerificationError("JWT HS256 verification key is not configured.")
        signing_key: Any = secret
    else:
        jwks_url = settings.effective_jwks_url
        if jwk_client is None:
            if not jwks_url:
                raise JWTVerificationError("JWT JWKS endpoint is not configured.")
            jwk_client = get_jwk_client(jwks_url)
        try:
            signing_key = jwk_client.get_signing_key_from_jwt(token).key
        except Exception as exc:
            raise JWTVerificationError("Unable to resolve token signing key.") from exc

    issuer = settings.effective_jwt_issuer
    decode_options = {
        "require": ["sub", "exp"],
        "verify_signature": True,
        "verify_exp": True,
        "verify_aud": bool(settings.supabase_jwt_audience),
        "verify_iss": bool(issuer),
    }

    decode_kwargs: dict[str, Any] = {
        "algorithms": [alg],
        "options": decode_options,
    }
    if decode_options["verify_aud"]:
        decode_kwargs["audience"] = settings.supabase_jwt_audience
    if decode_options["verify_iss"]:
        decode_kwargs["issuer"] = issuer

    try:
        payload = jwt.decode(token, signing_key, **decode_kwargs)
    except InvalidTokenError as exc:
        raise JWTVerificationError("Invalid or expired authentication token.") from exc

    if not payload.get("sub"):
        raise JWTVerificationError("Token missing subject claim.")

    return payload


def is_recovery_jwt(claims: dict[str, Any]) -> bool:
    """Return True if verified Supabase JWT claims represent a password recovery token."""
    amr = claims.get("amr")
    if isinstance(amr, list):
        for entry in amr:
            if isinstance(entry, dict) and entry.get("method") == "recovery":
                return True
            if entry == "recovery":
                return True
    return claims.get("token_use") == "recovery" or claims.get("type") == "recovery"
