from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Boolean, Enum, Float, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import enum
from config import DATABASE_URL

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class RoleEnum(str, enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    CONTEST_MANAGER = "CONTEST_MANAGER"
    PARTICIPANT = "PARTICIPANT"

class ContestJoinEnum(str, enum.Enum):
    OPEN = "OPEN"
    APPROVAL_BASED = "APPROVAL_BASED"
    PASSWORD_PROTECTED = "PASSWORD_PROTECTED"

class SubmissionStatusEnum(str, enum.Enum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    ACCEPTED = "ACCEPTED"
    WRONG_ANSWER = "WRONG_ANSWER"
    TIME_LIMIT_EXCEEDED = "TIME_LIMIT_EXCEEDED"
    RUNTIME_ERROR = "RUNTIME_ERROR"
    COMPILATION_ERROR = "COMPILATION_ERROR"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String)
    password_hash = Column(String)
    role = Column(Enum(RoleEnum), default=RoleEnum.PARTICIPANT)
    is_banned = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    contest_participants = relationship("ContestParticipant", back_populates="user")
    submissions = relationship("Submission", back_populates="user")
    logs = relationship("SystemLog", back_populates="user")

class Contest(Base):
    __tablename__ = "contests"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    creator_id = Column(Integer, ForeignKey("users.id"))
    join_type = Column(Enum(ContestJoinEnum), default=ContestJoinEnum.OPEN)
    password_hash = Column(String, nullable=True)
    is_published = Column(Boolean, default=False)
    leaderboard_frozen = Column(Boolean, default=False)
    leaderboard_visible = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    problems = relationship("Problem", back_populates="contest", cascade="all, delete-orphan")
    participants = relationship("ContestParticipant", back_populates="contest", cascade="all, delete-orphan")
    submissions = relationship("Submission", cascade="all, delete-orphan")

class Problem(Base):
    __tablename__ = "problems"
    
    id = Column(Integer, primary_key=True, index=True)
    contest_id = Column(Integer, ForeignKey("contests.id"))
    title = Column(String, index=True)
    description = Column(Text)
    points = Column(Integer, default=100)
    time_limit = Column(Integer, default=2)
    memory_limit = Column(Integer, default=256)
    test_cases = Column(JSON)
    is_published = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    contest = relationship("Contest", back_populates="problems")
    submissions = relationship("Submission", back_populates="problem")

class ContestParticipant(Base):
    __tablename__ = "contest_participants"
    
    id = Column(Integer, primary_key=True, index=True)
    contest_id = Column(Integer, ForeignKey("contests.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    username = Column(String, nullable=True)
    password_hash = Column(String, nullable=True)
    is_approved = Column(Boolean, default=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    
    contest = relationship("Contest", back_populates="participants")
    user = relationship("User", back_populates="contest_participants")

class Submission(Base):
    __tablename__ = "submissions"
    
    id = Column(Integer, primary_key=True, index=True)
    problem_id = Column(Integer, ForeignKey("problems.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    contest_id = Column(Integer, ForeignKey("contests.id"), nullable=True)
    code = Column(Text)
    language = Column(String)
    status = Column(Enum(SubmissionStatusEnum), default=SubmissionStatusEnum.PENDING)
    result = Column(JSON, nullable=True)
    execution_time = Column(Float, nullable=True)
    memory_used = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    problem = relationship("Problem", back_populates="submissions")
    user = relationship("User", back_populates="submissions")

class SystemLog(Base):
    __tablename__ = "system_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String)
    resource = Column(String)
    ip_address = Column(String, nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="logs")

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
