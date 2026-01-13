from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db, Contest, Problem, ContestParticipant, User, RoleEnum, Submission
from auth.routes import get_current_user
from auth.security import hash_password, verify_password
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

router = APIRouter(prefix="/contests", tags=["contests"])

class ProblemCreate(BaseModel):
    title: str
    description: str
    points: int = 100
    time_limit: int = 2
    memory_limit: int = 256

class ContestCreate(BaseModel):
    title: str
    description: str
    join_type: str = "OPEN"
    password: Optional[str] = None

class ContestUpdate(BaseModel):
    title: str = None
    description: str = None
    join_type: str = None
    password: Optional[str] = None
    leaderboard_frozen: bool = None
    leaderboard_visible: bool = None

class ProblemResponse(BaseModel):
    id: int
    title: str
    description: str
    points: int
    time_limit: int
    memory_limit: int

class ContestResponse(BaseModel):
    id: int
    title: str
    description: str
    join_type: str
    creator_id: int
    is_published: bool
    leaderboard_frozen: bool
    leaderboard_visible: bool
    created_at: str

@router.post("/", response_model=ContestResponse)
def create_contest(req: ContestCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in [RoleEnum.SUPER_ADMIN, RoleEnum.CONTEST_MANAGER]:
        raise HTTPException(status_code=403, detail="Only admins and managers can create contests")
    
    contest = Contest(
        title=req.title,
        description=req.description,
        creator_id=current_user.id,
        join_type=req.join_type,
        password_hash=hash_password(req.password) if req.password else None
    )
    db.add(contest)
    db.commit()
    db.refresh(contest)
    
    return {
        "id": contest.id,
        "title": contest.title,
        "description": contest.description,
        "join_type": contest.join_type,
        "creator_id": contest.creator_id,
        "is_published": contest.is_published,
        "leaderboard_frozen": contest.leaderboard_frozen,
        "leaderboard_visible": contest.leaderboard_visible,
        "created_at": contest.created_at.isoformat()
    }

@router.get("/", response_model=List[ContestResponse])
def list_contests(db: Session = Depends(get_db)):
    contests = db.query(Contest).filter(Contest.is_published == True).all()
    return [{
        "id": c.id,
        "title": c.title,
        "description": c.description,
        "join_type": c.join_type,
        "creator_id": c.creator_id,
        "is_published": c.is_published,
        "leaderboard_frozen": c.leaderboard_frozen,
        "leaderboard_visible": c.leaderboard_visible,
        "created_at": c.created_at.isoformat()
    } for c in contests]

@router.get("/{contest_id}", response_model=ContestResponse)
def get_contest(contest_id: int, db: Session = Depends(get_db)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    return {
        "id": contest.id,
        "title": contest.title,
        "description": contest.description,
        "join_type": contest.join_type,
        "creator_id": contest.creator_id,
        "is_published": contest.is_published,
        "leaderboard_frozen": contest.leaderboard_frozen,
        "leaderboard_visible": contest.leaderboard_visible,
        "created_at": contest.created_at.isoformat()
    }

@router.put("/{contest_id}")
def update_contest(contest_id: int, req: ContestUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    if current_user.role != RoleEnum.SUPER_ADMIN and contest.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if req.title:
        contest.title = req.title
    if req.description:
        contest.description = req.description
    if req.join_type:
        contest.join_type = req.join_type
    if req.password:
        contest.password_hash = hash_password(req.password)
    if req.leaderboard_frozen is not None:
        contest.leaderboard_frozen = req.leaderboard_frozen
    if req.leaderboard_visible is not None:
        contest.leaderboard_visible = req.leaderboard_visible
    
    db.commit()
    return {"message": "Contest updated"}

@router.post("/{contest_id}/publish")
def publish_contest(contest_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    if current_user.role != RoleEnum.SUPER_ADMIN and contest.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    contest.is_published = True
    db.commit()
    return {"message": "Contest published"}

@router.post("/{contest_id}/problems", response_model=ProblemResponse)
def add_problem(contest_id: int, req: ProblemCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    if current_user.role != RoleEnum.SUPER_ADMIN and contest.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    problem = Problem(
        contest_id=contest_id,
        title=req.title,
        description=req.description,
        points=req.points,
        time_limit=req.time_limit,
        memory_limit=req.memory_limit,
        test_cases=[]
    )
    db.add(problem)
    db.commit()
    db.refresh(problem)
    
    return {
        "id": problem.id,
        "title": problem.title,
        "description": problem.description,
        "points": problem.points,
        "time_limit": problem.time_limit,
        "memory_limit": problem.memory_limit
    }

@router.get("/{contest_id}/problems", response_model=List[ProblemResponse])
def get_problems(contest_id: int, db: Session = Depends(get_db)):
    problems = db.query(Problem).filter(Problem.contest_id == contest_id).all()
    return [{
        "id": p.id,
        "title": p.title,
        "description": p.description,
        "points": p.points,
        "time_limit": p.time_limit,
        "memory_limit": p.memory_limit
    } for p in problems]

@router.post("/{contest_id}/join")
def join_contest(contest_id: int, password: Optional[str] = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    existing = db.query(ContestParticipant).filter(
        ContestParticipant.contest_id == contest_id,
        ContestParticipant.user_id == current_user.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a participant")
    
    if contest.join_type == "PASSWORD_PROTECTED":
        if not password or not verify_password(password, contest.password_hash):
            raise HTTPException(status_code=401, detail="Invalid password")
    
    is_approved = contest.join_type == "OPEN"
    participant = ContestParticipant(
        contest_id=contest_id,
        user_id=current_user.id,
        is_approved=is_approved
    )
    db.add(participant)
    db.commit()
    
    return {"message": "Joined contest", "needs_approval": not is_approved}

@router.get("/{contest_id}/participants")
def get_participants(contest_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    if current_user.role != RoleEnum.SUPER_ADMIN and contest.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    participants = db.query(ContestParticipant).filter(ContestParticipant.contest_id == contest_id).all()
    return [{"id": p.id, "user_id": p.user_id, "is_approved": p.is_approved} for p in participants]

@router.post("/{contest_id}/participants/{participant_id}/approve")
def approve_participant(contest_id: int, participant_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    
    if current_user.role != RoleEnum.SUPER_ADMIN and contest.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    participant = db.query(ContestParticipant).filter(ContestParticipant.id == participant_id).first()
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    
    participant.is_approved = True
    db.commit()
    return {"message": "Participant approved"}

@router.get("/{contest_id}/leaderboard")
def get_leaderboard(contest_id: int, db: Session = Depends(get_db)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest or not contest.leaderboard_visible:
        raise HTTPException(status_code=403, detail="Leaderboard not visible")
    
    participants = db.query(ContestParticipant).filter(
        ContestParticipant.contest_id == contest_id,
        ContestParticipant.is_approved == True
    ).all()
    
    leaderboard = []
    for idx, p in enumerate(participants, 1):
        solves = db.query(Submission).filter(
            Submission.user_id == p.user_id,
            Submission.contest_id == contest_id,
            Submission.status == "ACCEPTED"
        ).count()
        
        score = db.query(Submission).join(Problem).filter(
            Submission.user_id == p.user_id,
            Submission.contest_id == contest_id,
            Submission.status == "ACCEPTED"
        ).with_entities(lambda: 0).scalar() or 0
        
        leaderboard.append({
            "rank": idx,
            "user_id": p.user_id,
            "full_name": p.user.full_name,
            "solves": solves,
            "score": score
        })
    
    return leaderboard
