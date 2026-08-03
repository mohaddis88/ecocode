"""
EcoCode - Rate Limiting Middleware (middleware/rate_limiter.py)
Limits the /analyze endpoint to 10 requests per minute per IP address.
Adjust limits only with justification in AI_RULES.md.
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

# The rate limit string applied to /analyze
ANALYZE_RATE_LIMIT = "10/minute"
