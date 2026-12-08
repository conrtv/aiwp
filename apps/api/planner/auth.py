import os
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel


class Member(BaseModel):
    id: UUID
    email: str


bearer = Depends(HTTPBearer(auto_error=False))


def identity(credentials: HTTPAuthorizationCredentials | None = bearer) -> Member:
    if credentials is None:
        raise HTTPException(401, "Sign in to continue.")
    try:
        response = httpx.get(
            os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/user",
            headers={
                "Authorization": f"Bearer {credentials.credentials}",
                "apikey": os.environ["SUPABASE_ANON_KEY"],
            },
            timeout=8,
        )
    except (httpx.HTTPError, KeyError):
        raise HTTPException(503, "Sign-in service is unavailable. Try again.") from None
    if response.status_code in (401, 403):
        raise HTTPException(401, "Your session expired. Sign in again.")
    if response.status_code != 200:
        raise HTTPException(503, "Sign-in service is unavailable. Try again.")
    user = response.json()
    if not user.get("email_confirmed_at"):
        raise HTTPException(403, "Confirm your email to access the workspace.")
    return Member(id=user["id"], email=user["email"].strip().lower())
