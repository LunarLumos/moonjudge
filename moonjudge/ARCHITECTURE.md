# MoonJudge - Technical Architecture

## System Overview

MoonJudge is a distributed, event-driven online programming contest platform built with:

- **Backend**: FastAPI (Python)
- **Database**: PostgreSQL
- **Cache/Queue**: Redis
- **Frontend**: HTML/CSS/Vanilla JavaScript
- **Orchestration**: Docker Compose
- **Judge Runtime**: Isolated Python containers

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        User Browsers                        │
└────────────────────────┬──────────────────────────────────┘
                         │
                    ┌────▼────┐
                    │  Nginx   │ (Port 3000)
                    │ Frontend │
                    └────┬─────┘
                         │
              ┌──────────┴──────────┐
              │                     │
         ┌────▼────┐           ┌────▼────┐
         │ HTML    │           │  CSS    │
         │ Assets  │           │  Assets │
         └─────────┘           └─────────┘
                         │
              ┌──────────┴──────────┐
              │                     │
        ┌─────▼──────┐      ┌──────▼───┐
        │ API Calls  │      │  Static  │
        │  (JSON)    │      │  Assets  │
        └─────┬──────┘      └──────────┘
              │
              │ HTTP/HTTPS
              │
         ┌────▼──────────┐
         │  FastAPI      │ (Port 8000)
         │  Backend      │
         └────┬──────────┘
              │
      ┌───────┼───────┐
      │       │       │
  ┌───▼──┐ ┌─▼──┐ ┌──▼────┐
  │Auth  │ │API │ │Judge  │
  │Routes│ │Rout│ │Queue  │
  └──────┘ └─────┘ └──┬────┘
      │               │
      │       ┌───────┼────────┐
      │       │                │
  ┌───▼──────▼───┐        ┌────▼─────┐
  │  PostgreSQL  │        │   Redis   │
  │   Database   │        │  Cache    │
  │  (Port 5432) │        │ (Port 6379)
  └──────────────┘        └────┬──────┘
                               │
                    ┌──────────┼──────────┬──────────┐
                    │          │          │          │
              ┌─────▼───┐┌─────▼───┐┌────▼────┐
              │ Judge   ││ Judge   ││  Judge   │
              │Worker 1 ││Worker 2 ││ Worker 3 │
              └─────────┘└─────────┘└──────────┘
                    │          │          │
                    └──────────┼──────────┘
                               │
                        ┌──────▼──────┐
                        │   Sandbox   │
                        │  Execution  │
                        └─────────────┘
```

## Component Architecture

### 1. Frontend Layer

**Technology**: HTML5, CSS3, Vanilla JavaScript

**Responsibilities**:
- User interface rendering
- Form handling and validation
- API communication
- Authentication state management
- Real-time status updates

**Key Features**:
- Single-page application
- Responsive design
- Progressive enhancement
- Client-side routing
- Modal dialogs
- Dynamic content loading

**Browser APIs Used**:
- Fetch API for HTTP requests
- LocalStorage for token persistence
- DOM manipulation
- Event handling

### 2. Backend Layer

**Technology**: FastAPI (Python)

**Core Responsibilities**:
- Request routing and handling
- Business logic implementation
- Data validation
- Authorization and RBAC
- Database operations
- Job queuing

**Key Modules**:

#### 2.1 Authentication (auth/)
- JWT token generation/validation
- Password hashing with bcrypt
- Token refresh logic
- User session management

#### 2.2 User Management (users/)
- User CRUD operations
- Role assignment
- User banning
- Profile management
- List users for admins

#### 2.3 Contest Management (contests/)
- Contest CRUD
- Join request handling
- Participant approval
- Leaderboard calculation
- Contest visibility control

#### 2.4 Problem Management (problems/)
- Problem CRUD
- Test case management
- Problem publication
- Problem detail retrieval

#### 2.5 Submission Handling (submissions/)
- Submission creation
- Submission queueing
- Status tracking
- Result caching
- Code execution triggering

#### 2.6 System Logging (logs/)
- Audit trail maintenance
- Action logging
- User tracking
- IP logging

#### 2.7 Judge Coordination (judge/)
- Queue management
- Job creation
- Result polling

### 3. Database Layer

**Technology**: PostgreSQL 15

**Tables**:

1. **users**
   - id, email, full_name, password_hash, role, is_banned, timestamps

2. **contests**
   - id, title, description, creator_id, join_type, password_hash
   - is_published, leaderboard_frozen, leaderboard_visible, timestamps

3. **problems**
   - id, contest_id, title, description, points
   - time_limit, memory_limit, test_cases (JSON), is_published, timestamps

4. **contest_participants**
   - id, contest_id, user_id, username, password_hash
   - is_approved, joined_at

5. **submissions**
   - id, problem_id, user_id, contest_id, code, language
   - status, result (JSON), execution_time, memory_used, created_at

6. **system_logs**
   - id, user_id, action, resource, ip_address, details (JSON), created_at

**Relationships**:
- User → Contests (1:N)
- Contest → Problems (1:N)
- Contest → ContestParticipants (1:N)
- User → ContestParticipants (1:N)
- Problem → Submissions (1:N)
- User → Submissions (1:N)
- Contest → Submissions (1:N)
- User → SystemLogs (1:N)

### 4. Cache & Queue Layer

**Technology**: Redis 7

**Data Structures**:

1. **Submission Queue**
   - Key: `judge_queue`
   - Type: List
   - Content: JSON-serialized submission jobs
   - Purpose: Async job processing

2. **Execution Queue**
   - Key: `run_queue`
   - Type: List
   - Content: JSON-serialized code run jobs
   - Purpose: Test execution before submit

3. **Result Cache**
   - Key: `submission:{id}`
   - Type: String (JSON)
   - TTL: 3600 seconds
   - Purpose: Fast result retrieval

4. **Run Cache**
   - Key: `run:{id}`
   - Type: String
   - TTL: 300 seconds
   - Purpose: Track test execution status

**Queue Format**:
```json
{
  "submission_id": 123,
  "problem_id": 456,
  "code": "print('hello')",
  "language": "python",
  "test_cases": [...],
  "time_limit": 2,
  "memory_limit": 256
}
```

### 5. Judge Worker Layer

**Technology**: Python 3.11

**Components**:

1. **Queue Listener**
   - Polls Redis for jobs
   - Processes one job at a time
   - Non-blocking wait

2. **Executor**
   - Spawns subprocess
   - Runs user code
   - Captures output
   - Handles errors

3. **Validator**
   - Compares expected vs actual output
   - Tracks test results
   - Determines overall status

4. **Result Handler**
   - Caches results in Redis
   - Records status
   - Handles cleanup

**Job Processing**:
```
1. Poll Redis for job
2. Deserialize job JSON
3. Create subprocess with isolation
4. Execute code with test input
5. Capture stdout/stderr
6. Compare with expected output
7. Determine status (ACCEPTED/WRONG_ANSWER/etc)
8. Cache result in Redis
9. Repeat
```

## Data Flow Diagrams

### Registration Flow
```
User Form
    │
    ▼
POST /auth/register
    │
    ├─ Validate name (not empty)
    ├─ Validate email (unique)
    ├─ Hash password
    └─ Insert into database
    │
    ▼
Generate JWT Token
    │
    ▼
Return token to frontend
    │
    ▼
Frontend stores token
    │
    ▼
Redirect to dashboard
```

### Submission Flow
```
User writes code
    │
    ▼
POST /submissions/
    │
    ├─ Validate user is participant
    ├─ Create Submission record
    ├─ Push job to judge_queue
    └─ Return submission ID
    │
    ▼
[Judge Worker Processing]
    │
    ├─ Poll judge_queue
    ├─ Deserialize job
    ├─ Execute code
    ├─ Validate output
    └─ Cache result
    │
    ▼
[Frontend Polling]
    │
    ├─ GET /submissions/{id}
    ├─ Check cached result
    └─ Update UI
    │
    ▼
Display result to user
```

### Contest Participation Flow
```
User views contests
    │
    ▼
GET /contests/
    │
    ├─ Filter published contests
    └─ Return to frontend
    │
    ▼
User clicks "Join Contest"
    │
    ▼
POST /contests/{id}/join
    │
    ├─ Check join type
    ├─ Validate password (if needed)
    ├─ Create ContestParticipant
    ├─ Set is_approved based on type
    └─ Return status
    │
    ▼
If approval needed:
    │
    ├─ Admin reviews
    ├─ POST /contests/{id}/participants/{id}/approve
    ├─ Update is_approved
    └─ Notify user
    │
    ▼
User can now see problems
```

## Security Architecture

### Authentication
```
Client                          Server
  │
  │ email + password
  ├──────────────────────────►
  │                             Hash password
  │                             Check against stored hash
  │
  │◄──────── JWT token ─────────
  │
  │ API request + token
  ├──────────────────────────►
  │                             Verify JWT
  │                             Extract user_id
  │                             Check authorization
  │
  │◄───────── response ─────────
```

### Code Execution Isolation
```
User Code
    │
    ▼
Write to temp file
    │
    ▼
subprocess.Popen()
    │
    ├─ Isolated process
    ├─ Input via stdin
    ├─ Timeout after N seconds
    ├─ No network access
    └─ Memory limited
    │
    ▼
Capture stdout
    │
    ▼
Compare with expected
    │
    ▼
Return result
```

### Password Hashing
```
User Password
    │
    ▼
bcrypt.hash() [cost=12]
    │
    ├─ Generate salt
    ├─ Hash password
    └─ Store hash
    │
    ▼
On login:
    │
    ├─ bcrypt.verify(password, hash)
    └─ Boolean result
```

## API Design

### Endpoint Categories

**Authentication**
```
POST   /auth/register    - Register new user
POST   /auth/login       - Authenticate user
GET    /auth/me          - Current user info
```

**Users**
```
GET    /users/           - List all users (admin)
GET    /users/me         - Current user
PUT    /users/{id}       - Update user (admin)
DELETE /users/{id}       - Delete user (admin)
```

**Contests**
```
POST   /contests/        - Create contest
GET    /contests/        - List contests
GET    /contests/{id}    - Contest details
PUT    /contests/{id}    - Update contest
POST   /contests/{id}/publish   - Publish
POST   /contests/{id}/join      - Join contest
GET    /contests/{id}/participants
POST   /contests/{id}/participants/{pid}/approve
GET    /contests/{id}/leaderboard
```

**Problems**
```
GET    /problems/{id}            - Problem details
PUT    /problems/{id}            - Update
POST   /problems/{id}/test-cases - Add test case
DELETE /problems/{id}            - Delete
```

**Submissions**
```
POST   /submissions/             - Submit
GET    /submissions/{id}         - Get status
GET    /submissions/user/{id}    - User submissions
POST   /submissions/{id}/run     - Run code
```

**Logs**
```
GET    /logs/                    - Get logs (admin)
POST   /logs/                    - Create log
```

### Request/Response Format

**Register Request**
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "secure_password"
}
```

**Login Response**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "token_type": "bearer"
}
```

**Submission Request**
```json
{
  "problem_id": 123,
  "contest_id": 456,
  "code": "print('hello world')",
  "language": "python"
}
```

**Submission Response**
```json
{
  "id": 789,
  "status": "PENDING",
  "execution_time": null,
  "memory_used": null
}
```

## Performance Characteristics

### Latency Targets
- Authentication: < 100ms
- Contest listing: < 200ms
- Problem details: < 150ms
- Submission creation: < 100ms
- Execution completion: 1-5 seconds

### Throughput
- Submissions per second: 200
- Concurrent executions: 100
- API requests per second: 1000+

### Database Performance
- Connection pool: 20 connections
- Query optimization: Indexed on email, contest_id, problem_id
- Batch operations: Supported for bulk updates

### Cache Performance
- TTL for submissions: 1 hour
- TTL for runs: 5 minutes
- Memory limit: Dynamic based on available RAM

## Deployment Topology

### Development
```
Single machine running:
- Backend (FastAPI)
- Frontend (Nginx)
- PostgreSQL
- Redis
- 3 Judge Workers
```

### Production Options

**Option 1: Single Server**
- All services on one machine
- Works for < 1000 concurrent users

**Option 2: Multiple Servers**
```
Load Balancer
    ├─ Backend Server 1
    ├─ Backend Server 2
    └─ Backend Server 3
Frontend Server
Database Server
Redis Server
Judge Servers (Scale to 10+)
```

**Option 3: Kubernetes**
- Deploy on K8s cluster
- Auto-scaling
- Service mesh
- Persistent volumes

## Monitoring & Observability

### Metrics to Monitor
- Response times (API endpoints)
- Database query times
- Redis queue length
- Judge worker throughput
- Error rates
- CPU/Memory usage
- Database connections

### Logging
- Application logs (stdout)
- Access logs (nginx)
- Database logs
- Error tracking

### Health Checks
- Backend: /health endpoint
- Database: Connection test
- Redis: PING command
- Judge workers: Processing check

## Scaling Strategy

### Horizontal Scaling

1. **Backend**: Add more FastAPI instances behind load balancer
2. **Judge Workers**: Add more worker containers
3. **Redis**: Use Redis Cluster for high throughput
4. **Database**: Use replication + read replicas

### Vertical Scaling

1. Increase machine resources (CPU/RAM)
2. Optimize database queries
3. Enable compression
4. Cache frequently accessed data

## Future Enhancement Possibilities

1. **Multiple Languages**
   - C++, Java, JavaScript, Go
   - Language-specific sandboxing

2. **Real-time Features**
   - WebSocket support
   - Live leaderboard updates
   - Real-time notifications

3. **Advanced Features**
   - Practice mode with hints
   - Plagiarism detection
   - Problem tags and search
   - Discussion forums
   - Contest replays

4. **Analytics**
   - User performance tracking
   - Problem difficulty estimation
   - Learning curves

5. **Integration**
   - GitHub integration
   - Email notifications
   - Slack integration

---

**Made by:** Aifee Aadil
