from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, SystemLog, User, RoleEnum
from auth.routes import get_current_user
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/logs", tags=["logs"])

class LogResponse(BaseModel):
    id: int
    user_id: int = None
    action: str
    resource: str
    ip_address: str = None
    created_at: str

def require_super_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != RoleEnum.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Only SUPER_ADMIN can access logs")
    return current_user

@router.get("/", response_model=List[LogResponse])
def get_logs(limit: int = 100, db: Session = Depends(get_db), admin: User = Depends(require_super_admin)):
    logs = db.query(SystemLog).order_by(SystemLog.created_at.desc()).limit(limit).all()
    return [{
        "id": log.id,
        "user_id": log.user_id,
        "action": log.action,
        "resource": log.resource,
        "ip_address": log.ip_address,
        "created_at": log.created_at.isoformat()
    } for log in logs]

@router.post("/")
def create_log(action: str, resource: str, ip_address: str = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    log = SystemLog(
        user_id=current_user.id,
        action=action,
        resource=resource,
        ip_address=ip_address
    )
    db.add(log)
    db.commit()
    return {"message": "Log created"}
