from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.auth.deps import get_current_user
from app.credits.service import credits

router = APIRouter(prefix="/credits", tags=["credits"])


@router.get("/balance")
async def balance(user: dict = Depends(get_current_user)):
    return {"balance": await credits.balance(user["id"]), "unit": "interview minute"}


@router.get("/ledger")
async def ledger(limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                 user: dict = Depends(get_current_user)):
    return {"items": await credits.ledger(user["id"], limit, offset)}
