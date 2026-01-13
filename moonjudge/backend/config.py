import os
from datetime import timedelta

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://moonjudge:moonjudge_pass@postgres:5432/moonjudge")
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
JWT_SECRET = os.getenv("JWT_SECRET", "your-super-secret-jwt-key-change-in-production-12345")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRATION = timedelta(hours=24)

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

JUDGE_WORKER_COUNT = int(os.getenv("JUDGE_WORKER_COUNT", "3"))
MAX_SUBMISSION_QUEUE_SIZE = int(os.getenv("MAX_SUBMISSION_QUEUE_SIZE", "1000"))
MAX_CONCURRENT_SUBMISSIONS = 200
MAX_CONCURRENT_RUNS = 100

JUDGE_TIME_LIMIT = 5
JUDGE_MEMORY_LIMIT = 256
JUDGE_CPU_LIMIT = 1

SUPER_ADMIN_EMAIL = "aifee@hacker.com"
SUPER_ADMIN_PASSWORD = "aifee1234"
SUPER_ADMIN_NAME = "Aifee Aadil"
