from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db, User, RoleEnum
from auth.security import hash_password
from auth.routes import get_current_user
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/users", tags=["users"])

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_banned: bool
    created_at: str

class UserUpdateRequest(BaseModel):
    full_name: str = None
    role: str = None
    is_banned: bool = None
    password: str = None

def require_super_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != RoleEnum.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Only SUPER_ADMIN can perform this action")
    return current_user

@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role.value,
        "is_banned": current_user.is_banned,
        "created_at": current_user.created_at.isoformat()
    }

@router.get("/", response_model=List[UserResponse])
def list_users(db: Session = Depends(get_db), admin: User = Depends(require_super_admin)):
    users = db.query(User).all()
    return [{
        "id": u.id,
        "email": u.email,
        "full_name": u.full_name,
        "role": u.role.value,
        "is_banned": u.is_banned,
        "created_at": u.created_at.isoformat()
    } for u in users]

@router.put("/{user_id}")
def update_user(user_id: int, req: UserUpdateRequest, db: Session = Depends(get_db), admin: User = Depends(require_super_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if req.full_name:
        user.full_name = req.full_name
    if req.role:
        user.role = RoleEnum(req.role)
    if req.is_banned is not None:
        user.is_banned = req.is_banned
    if req.password:
        user.password_hash = hash_password(req.password)
    
    db.commit()
    return {"message": "User updated"}

@router.delete("/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_super_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}
