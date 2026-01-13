from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import Base, engine, SessionLocal, User, RoleEnum
from auth.security import hash_password
from config import SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, SUPER_ADMIN_NAME
from auth import routes as auth_routes
from users import routes as users_routes
from contests import routes as contests_routes
from problems import routes as problems_routes
from submissions import routes as submissions_routes
from logs import routes as logs_routes
import uvicorn

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    existing_admin = db.query(User).filter(User.email == SUPER_ADMIN_EMAIL).first()
    if not existing_admin:
        admin = User(
            email=SUPER_ADMIN_EMAIL,
            full_name=SUPER_ADMIN_NAME,
            password_hash=hash_password(SUPER_ADMIN_PASSWORD),
            role=RoleEnum.SUPER_ADMIN
        )
        db.add(admin)
        db.commit()
    db.close()
    
    yield

app = FastAPI(title="MoonJudge", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(users_routes.router)
app.include_router(contests_routes.router)
app.include_router(problems_routes.router)
app.include_router(submissions_routes.router)
app.include_router(logs_routes.router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
