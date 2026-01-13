from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, Submission, Problem, User, SubmissionStatusEnum
from auth.routes import get_current_user
from redis_client import redis_client
from pydantic import BaseModel
from typing import List
import json
import uuid

router = APIRouter(prefix="/submissions", tags=["submissions"])

class SubmissionRequest(BaseModel):
    problem_id: int
    contest_id: int
    code: str
    language: str = "python"

class SubmissionResponse(BaseModel):
    id: int
    status: str
    execution_time: float = None
    memory_used: float = None

@router.post("/", response_model=SubmissionResponse)
def submit_solution(req: SubmissionRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = db.query(Problem).filter(Problem.id == req.problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    submission = Submission(
        problem_id=req.problem_id,
        user_id=current_user.id,
        contest_id=req.contest_id,
        code=req.code,
        language=req.language,
        status=SubmissionStatusEnum.PENDING
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    
    job = {
        "submission_id": submission.id,
        "problem_id": problem.id,
        "code": req.code,
        "language": req.language,
        "test_cases": problem.test_cases,
        "time_limit": problem.time_limit,
        "memory_limit": problem.memory_limit
    }
    
    redis_client.rpush("judge_queue", json.dumps(job))
    
    return {
        "id": submission.id,
        "status": submission.status.value,
        "execution_time": None,
        "memory_used": None
    }

@router.get("/{submission_id}", response_model=SubmissionResponse)
def get_submission(submission_id: int, db: Session = Depends(get_db)):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    return {
        "id": submission.id,
        "status": submission.status.value,
        "execution_time": submission.execution_time,
        "memory_used": submission.memory_used
    }

@router.get("/user/{user_id}")
def get_user_submissions(user_id: int, db: Session = Depends(get_db)):
    submissions = db.query(Submission).filter(Submission.user_id == user_id).all()
    return [{
        "id": s.id,
        "problem_id": s.problem_id,
        "status": s.status.value,
        "created_at": s.created_at.isoformat()
    } for s in submissions]

@router.post("/run")
def run_code(req: SubmissionRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = db.query(Problem).filter(Problem.id == req.problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    # Convert test_cases from database format
    test_cases = []
    if hasattr(problem, 'test_cases') and problem.test_cases:
        # test_cases is JSON array of objects with input and expected_output
        import json as json_lib
        if isinstance(problem.test_cases, str):
            test_cases = json_lib.loads(problem.test_cases)
        else:
            test_cases = problem.test_cases
    
    # Execute code directly for "run" (immediate feedback)
    from judge.worker import execute_code
    result = execute_code(
        req.code,
        req.language,
        test_cases,
        problem.time_limit,
        problem.memory_limit
    )
    
    return result
