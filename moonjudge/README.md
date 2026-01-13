# MoonJudge - Online Programming Contest Platform

A production-ready online programming contest platform built with FastAPI, PostgreSQL, Redis, and vanilla JavaScript.

## Features

- **User Management**: Registration, authentication, and role-based access control
- **Role-Based Access**: SUPER_ADMIN, CONTEST_MANAGER, PARTICIPANT
- **Contests**: Create, manage, and participate in programming contests
- **Problems**: Add problems with test cases and time/memory limits
- **Submissions**: Submit and run code with instant feedback
- **Judge System**: Multi-worker code execution system with safety sandboxing
- **Leaderboard**: Real-time leaderboards with filtering and visibility controls
- **Admin Dashboard**: Full system management and monitoring
- **Modern UI**: Cosmic-inspired glassmorphism design with smooth animations

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- At least 4GB RAM available

### Running the Platform

```bash
cd moonjudge
docker compose up --build
```

The platform will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## Default Credentials

```
Email: aifee@hacker.com
Password: aifee1234
Role: SUPER_ADMIN
```

## Architecture

### Backend
- **Framework**: FastAPI
- **Database**: PostgreSQL
- **Cache/Queue**: Redis
- **Authentication**: JWT

### Frontend
- **HTML/CSS/JavaScript**: Vanilla (No frameworks)
- **Design**: Glassmorphism with cosmic theme
- **Responsive**: Mobile, tablet, and desktop

### Judge System
- **Multiple Workers**: 3 parallel judge workers
- **Language Support**: Python (extensible)
- **Sandbox**: Isolated execution environment
- **Limits**: CPU, Memory, Time constraints

## Project Structure

```
moonjudge/
├── docker-compose.yml       # Docker orchestration
├── .env                     # Environment configuration
├── backend/
│   ├── main.py             # FastAPI application
│   ├── config.py           # Configuration
│   ├── database.py         # Database models
│   ├── redis_client.py     # Redis connection
│   ├── auth/               # Authentication routes
│   ├── users/              # User management
│   ├── contests/           # Contest management
│   ├── problems/           # Problem management
│   ├── submissions/        # Submission handling
│   ├── judge/              # Judge worker
│   ├── logs/               # System logging
│   └── Dockerfile
├── frontend/
│   ├── index.html          # Home page
│   ├── login.html          # Login page
│   ├── register.html       # Registration
│   ├── dashboard.html      # User dashboard
│   ├── contests.html       # Contests listing
│   ├── contest.html        # Contest page
│   ├── problem.html        # Problem solver
│   ├── admin.html          # Admin panel
│   ├── css/style.css       # Styling
│   ├── js/                 # JavaScript modules
│   ├── Dockerfile
│   └── nginx.conf
└── judge-runtime/
    ├── worker.py           # Judge worker process
    ├── Dockerfile
    └── requirements.txt
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user

### Users
- `GET /users/` - List all users
- `PUT /users/{id}` - Update user
- `DELETE /users/{id}` - Delete user

### Contests
- `GET /contests/` - List contests
- `POST /contests/` - Create contest
- `GET /contests/{id}` - Get contest details
- `POST /contests/{id}/join` - Join contest
- `GET /contests/{id}/leaderboard` - Get leaderboard

### Problems
- `GET /problems/{id}` - Get problem details
- `PUT /problems/{id}` - Update problem
- `POST /problems/{id}/test-cases` - Add test case

### Submissions
- `POST /submissions/` - Submit solution
- `GET /submissions/{id}` - Get submission status
- `POST /submissions/{id}/run` - Run code (not submitted)

### Logs
- `GET /logs/` - Get system logs

## Environment Variables

```
DATABASE_URL=postgresql://moonjudge:moonjudge_pass@postgres:5432/moonjudge
REDIS_URL=redis://redis:6379/0
JWT_SECRET=your-super-secret-jwt-key-change-in-production-12345
JWT_ALGORITHM=HS256
BACKEND_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
JUDGE_WORKER_COUNT=3
MAX_SUBMISSION_QUEUE_SIZE=1000
```

## Performance Specifications

- Handles 10,000+ users
- Supports 200 concurrent submissions
- 100 concurrent code executions
- Multiple judge workers for parallelization
- Redis-based queuing for backpressure handling

## Security Features

- JWT-based authentication
- Strict RBAC with role separation
- Docker-based code sandboxing
- Resource limits (CPU, memory, time)
- Protection against infinite loops and fork bombs
- Comprehensive audit logging

## Development

### Backend Development

1. Install dependencies:
```bash
cd backend
pip install -r requirements.txt
```

2. Run locally:
```bash
python main.py
```

### Frontend Development

The frontend is served by nginx and can be modified directly. Changes are reflected immediately.

## Troubleshooting

### Port Already in Use
```bash
docker compose down
docker system prune -a
docker compose up --build
```

### Database Connection Error
Ensure PostgreSQL container is healthy:
```bash
docker compose ps
```

### Judge Worker Not Processing
Check Redis connection and ensure judge-worker containers are running:
```bash
docker compose logs judge-worker-1
```

## Future Enhancements

- Support for multiple programming languages
- Real-time collaboration
- Discussion forums
- Practice mode with hints
- Contest replays and analysis
- Advanced statistics and analytics
- Mobile app

## License

MIT License

## Made by

Aifee Aadil
