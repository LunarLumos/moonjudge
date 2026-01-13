# MoonJudge Deployment Guide

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- Linux/macOS/Windows with WSL2
- Minimum 4GB RAM
- 10GB free disk space

## Quick Deployment

### 1. Clone/Setup Repository

```bash
cd /home/aifee/platform/test_3
cd moonjudge
```

### 2. Configure Environment (Optional)

Edit `.env` if you need custom settings:

```bash
nano .env
```

### 3. Start the System

```bash
docker compose up --build
```

This will:
- Build all Docker images
- Create and start all containers
- Initialize the database
- Create the default super admin
- Start the web server

### 4. Verify Services

Wait for output showing all services are healthy:

```
moonjudge_postgres  ✓ healthy
moonjudge_redis    ✓ healthy
moonjudge_backend  ✓ running
moonjudge_frontend ✓ running
judge-worker-1/2/3 ✓ running
```

### 5. Access the Platform

Open your browser and navigate to:

- **Main Application**: http://localhost:3000
- **API Docs**: http://localhost:8000/docs
- **API Redoc**: http://localhost:8000/redoc

### 6. First Login

Use the default credentials:

```
Email: aifee@hacker.com
Password: aifee1234
```

## Troubleshooting

### Services Not Starting

```bash
# Check logs
docker compose logs

# Check specific service
docker compose logs backend
docker compose logs postgres
docker compose logs redis

# Rebuild everything
docker compose down -v
docker compose up --build
```

### Database Issues

```bash
# Reset database
docker compose down -v
docker compose up --build
```

### Port Conflicts

If ports 3000, 8000, 5432, or 6379 are already in use:

```bash
# Change in docker-compose.yml
# For example, change 3000:80 to 3001:80
```

### High Memory Usage

Judge workers can use significant memory. If system is slow:

```bash
# Reduce judge workers in docker-compose.yml
# Comment out judge-worker-2 and judge-worker-3
```

## Health Checks

### Backend API Health

```bash
curl http://localhost:8000/health
```

Should return: `{"status":"healthy"}`

### Database Connection

```bash
docker exec moonjudge_postgres psql -U moonjudge -d moonjudge -c "SELECT 1"
```

### Redis Connection

```bash
docker exec moonjudge_redis redis-cli ping
```

## Admin Operations

### Access Admin Panel

1. Login with default credentials
2. Click "Admin Panel" in sidebar (only visible to admins)

### Create New Contest

1. Go to Admin Panel
2. Click "Contests" tab
3. Click "New Contest"
4. Fill in details and publish

### Add Problems

1. Open a contest
2. Click "Problems" 
3. Add problem with description and test cases

### Manage Users

1. Go to Admin Panel
2. Click "Users" tab
3. Edit roles, ban users, reset passwords

### View System Logs

1. Go to Admin Panel
2. Click "System Logs" tab
3. Filter by action/resource

## Performance Tuning

### Increase Judge Workers

Edit `docker-compose.yml` and add more judge-worker services:

```yaml
judge-worker-4:
  build:
    context: ./judge-runtime
    dockerfile: Dockerfile
  container_name: moonjudge_judge_worker_4
  environment:
    REDIS_URL: redis://redis:6379/0
  depends_on:
    redis:
      condition: service_healthy
  volumes:
    - judge_workspace:/tmp/judge
```

### Database Performance

Enable connection pooling in `backend/config.py`:

```python
DATABASE_URL = "postgresql://user:pass@host/db?pool_size=20&max_overflow=0"
```

### Nginx Caching

Modify `frontend/nginx.conf` to enable more aggressive caching:

```nginx
location ~* \.(js|css)$ {
    expires 1m;
    add_header Cache-Control "public";
}
```

## Production Deployment

### Security Updates Required

1. Change JWT_SECRET in `.env`
2. Change database password
3. Enable HTTPS (use reverse proxy like nginx)
4. Set ALLOWED_HOSTS in backend
5. Disable debug mode
6. Use environment-specific configurations

### Database Backup

```bash
docker exec moonjudge_postgres pg_dump -U moonjudge moonjudge > backup.sql
```

### Restore from Backup

```bash
cat backup.sql | docker exec -i moonjudge_postgres psql -U moonjudge moonjudge
```

### Monitoring

Monitor container health:

```bash
docker stats
docker compose ps
```

View logs continuously:

```bash
docker compose logs -f
```

## Stopping the System

```bash
# Stop containers (preserve data)
docker compose stop

# Stop and remove containers
docker compose down

# Remove everything including volumes
docker compose down -v
```

## Advanced Configuration

### Custom Problem Languages

Edit `judge-runtime/worker.py` to support additional languages:

```python
if language == "python":
    process = subprocess.Popen(["python", "-c", code], ...)
elif language == "cpp":
    # Add C++ support
    process = subprocess.Popen(["g++", "-o", "/tmp/prog", code], ...)
```

### Custom Authentication

Extend `backend/auth/security.py` for OAuth, SAML, etc.

### Custom Database

Replace PostgreSQL with compatible database:

```yaml
postgres:
  image: mysql:8
  environment:
    MYSQL_ROOT_PASSWORD: root
    MYSQL_DATABASE: moonjudge
```

Update `DATABASE_URL` accordingly.

## Support

For issues or questions:
1. Check logs: `docker compose logs`
2. Review database: `docker exec moonjudge_postgres psql -U moonjudge`
3. Test API: Visit http://localhost:8000/docs

## Made by

Aifee Aadil
