# MoonJudge - Quick Start Checklist

## Pre-Deployment Checklist

### System Requirements
- [ ] Docker 20.10+ installed
- [ ] Docker Compose 2.0+ installed
- [ ] 4GB+ RAM available
- [ ] 10GB+ free disk space
- [ ] Ports 3000, 8000, 5432, 6379 available

### Environment Setup
- [ ] Clone/navigate to moonjudge directory
- [ ] Review .env file
- [ ] (Optional) Change JWT_SECRET for production
- [ ] (Optional) Change database password

## Deployment

### Start System
```bash
cd /home/aifee/platform/test_3/moonjudge
docker compose up --build
```

### Wait For Services
- [ ] PostgreSQL healthy (15-30 seconds)
- [ ] Redis healthy (10-20 seconds)
- [ ] Backend running (30-60 seconds)
- [ ] Frontend ready (10-20 seconds)
- [ ] Judge workers running (10-20 seconds)

### Expected Output
```
moonjudge_postgres   | ✓ healthy
moonjudge_redis      | ✓ healthy
moonjudge_backend    | INFO:     Uvicorn running on 0.0.0.0:8000
moonjudge_frontend   | nginx: ✓ running
judge-worker-1/2/3   | ✓ running
```

## Verification Steps

### 1. Frontend Access
- [ ] Open http://localhost:3000
- [ ] See landing page
- [ ] Can navigate to login/register

### 2. API Health
- [ ] Open http://localhost:8000/health
- [ ] See `{"status":"healthy"}`

### 3. API Documentation
- [ ] Open http://localhost:8000/docs
- [ ] See Swagger UI
- [ ] Can expand endpoints

### 4. Database Connection
```bash
docker exec moonjudge_postgres psql -U moonjudge -d moonjudge -c "SELECT 1"
# Should output: ?column?
#       1
```

### 5. Redis Connection
```bash
docker exec moonjudge_redis redis-cli ping
# Should output: PONG
```

## Initial Login & Setup

### 1. Login
- [ ] Go to http://localhost:3000/login.html
- [ ] Enter email: `aifee@hacker.com`
- [ ] Enter password: `aifee1234`
- [ ] Click Login
- [ ] Redirected to dashboard

### 2. Access Admin Panel
- [ ] On dashboard, click "Admin Panel"
- [ ] See Users, Contests, Logs tabs

### 3. Create First Contest
- [ ] Go to Admin Panel
- [ ] Click Contests
- [ ] Click "New Contest"
- [ ] Fill in title and description
- [ ] Set join type (OPEN/APPROVAL_BASED/PASSWORD)
- [ ] Click Create

### 4. Add Problem to Contest
- [ ] Open the created contest
- [ ] Click "Add Problem"
- [ ] Enter title, description
- [ ] Set time limit (2s), memory limit (256MB)
- [ ] Add test cases
- [ ] Save

### 5. Test Submission
- [ ] Logout and create a participant account
- [ ] Login as participant
- [ ] Go to Contests
- [ ] Join contest
- [ ] Open problem
- [ ] Write simple Python code
- [ ] Click "Run Code" to test
- [ ] Click "Submit" to submit
- [ ] Check leaderboard

## Troubleshooting Checklist

### Services Not Starting
- [ ] Check docker daemon is running: `docker ps`
- [ ] Check logs: `docker compose logs`
- [ ] Rebuild: `docker compose down -v && docker compose up --build`
- [ ] Check disk space: `df -h`

### Can't Access Frontend
- [ ] Check if running: `docker compose ps | grep frontend`
- [ ] Check port: `lsof -i :3000` (macOS/Linux)
- [ ] Restart: `docker compose restart frontend`
- [ ] Check logs: `docker compose logs frontend`

### Can't Access API
- [ ] Check if running: `docker compose ps | grep backend`
- [ ] Check logs: `docker compose logs backend`
- [ ] Test health: `curl http://localhost:8000/health`

### Database Connection Failed
- [ ] Check postgres: `docker compose ps postgres`
- [ ] Check health: `docker compose exec postgres pg_isready -U moonjudge`
- [ ] Reset DB: `docker compose down -v && docker compose up --build`

### Redis Connection Failed
- [ ] Check redis: `docker compose ps redis`
- [ ] Test connection: `docker compose exec redis redis-cli ping`
- [ ] Restart: `docker compose restart redis`

### Code Execution Not Working
- [ ] Check judge workers: `docker compose ps judge-worker`
- [ ] Check logs: `docker compose logs judge-worker-1`
- [ ] Check redis queue: `docker compose exec redis redis-cli llen judge_queue`
- [ ] Restart workers: `docker compose restart judge-worker-1 judge-worker-2 judge-worker-3`

## Performance Monitoring

### Check Container Stats
```bash
docker stats
```

### Check Database Connections
```bash
docker exec moonjudge_postgres psql -U moonjudge -d moonjudge -c "SELECT count(*) FROM pg_stat_activity"
```

### Check Redis Memory
```bash
docker exec moonjudge_redis redis-cli info memory
```

### Check Submission Queue
```bash
docker exec moonjudge_redis redis-cli llen judge_queue
```

## Maintenance Tasks

### Daily
- [ ] Check logs for errors: `docker compose logs | grep ERROR`
- [ ] Verify services running: `docker compose ps`

### Weekly
- [ ] Backup database: `docker exec moonjudge_postgres pg_dump -U moonjudge moonjudge > backup-$(date +%Y%m%d).sql`
- [ ] Check disk usage: `docker system df`
- [ ] Review system logs

### Monthly
- [ ] Clean up unused Docker images: `docker image prune`
- [ ] Clean up unused volumes: `docker volume prune`
- [ ] Review and rotate credentials if needed

## Shutdown Procedure

### Graceful Shutdown
```bash
docker compose down
```

### Complete Cleanup
```bash
docker compose down -v
```

### Export Database Before Cleanup
```bash
docker exec moonjudge_postgres pg_dump -U moonjudge moonjudge > final-backup.sql
```

## Post-Deployment

### For Production
- [ ] Change JWT_SECRET in .env
- [ ] Change database password
- [ ] Change default admin credentials
- [ ] Set up HTTPS/reverse proxy
- [ ] Configure firewall rules
- [ ] Set up automated backups
- [ ] Enable monitoring/alerting
- [ ] Configure log rotation
- [ ] Set resource limits in docker-compose
- [ ] Document your deployment

### For Development
- [ ] Share setup guide with team
- [ ] Document any custom changes
- [ ] Create user accounts for team
- [ ] Set up test contest and problems
- [ ] Test full workflow end-to-end

## Success Indicators

✅ System is successfully deployed when:

1. All containers are running and healthy
2. Can access frontend at http://localhost:3000
3. Can access API docs at http://localhost:8000/docs
4. Can login with default credentials
5. Can view admin panel
6. Can create contest
7. Can add problems with test cases
8. Can create user account
9. Can join contest and solve problems
10. Can view leaderboard
11. Judge workers process submissions
12. Logs show activity

## Support Resources

- README.md - Full documentation
- DEPLOYMENT.md - Detailed deployment guide
- FEATURES.md - Complete feature list
- docker-compose.yml - Service configuration
- Backend API docs: http://localhost:8000/docs

## Notes

- Default admin: aifee@hacker.com / aifee1234
- Frontend: localhost:3000
- API: localhost:8000
- Database: localhost:5432
- Redis: localhost:6379
- All data persists in Docker volumes

---

**Made by:** Aifee Aadil
