from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, Problem, User
from auth.routes import get_current_user
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/problems", tags=["problems"])

class TestCaseCreate(BaseModel):
    input: str
    expected_output: str

class ProblemDetailResponse(BaseModel):
    id: int
    title: str
    description: str
    points: int
    time_limit: int
    memory_limit: int

@router.get("/{problem_id}", response_model=ProblemDetailResponse)
def get_problem(problem_id: int, db: Session = Depends(get_db)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    return {
        "id": problem.id,
        "title": problem.title,
        "description": problem.description,
        "points": problem.points,
        "time_limit": problem.time_limit,
        "memory_limit": problem.memory_limit
    }

@router.put("/{problem_id}")
def update_problem(problem_id: int, updates: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    for key, value in updates.items():
        if hasattr(problem, key):
            setattr(problem, key, value)
    
    db.commit()
    return {"message": "Problem updated"}

@router.post("/{problem_id}/test-cases")
def add_test_case(problem_id: int, test_case: TestCaseCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    if not problem.test_cases:
        problem.test_cases = []
    
    problem.test_cases.append({"input": test_case.input, "expected_output": test_case.expected_output})
    db.commit()
    
    return {"message": "Test case added"}

@router.delete("/{problem_id}")
def delete_problem(problem_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    
    db.delete(problem)
    db.commit()
    return {"message": "Problem deleted"}
