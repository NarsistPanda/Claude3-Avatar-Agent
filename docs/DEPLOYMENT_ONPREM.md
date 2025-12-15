# On-Premises Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [System Requirements](#system-requirements)
3. [Installation Steps](#installation-steps)
4. [Configuration](#configuration)
5. [Network Setup](#network-setup)
6. [SSL/TLS Configuration](#ssltls-configuration)
7. [Backup & Recovery](#backup--recovery)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

1. **Docker** (version 20.10+)
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   ```

2. **Docker Compose** (version 2.0+)
   ```bash
   sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
   sudo chmod +x /usr/local/bin/docker-compose
   ```

3. **Node.js** 18+ (for development)
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

4. **Git**
   ```bash
   sudo apt-get update
   sudo apt-get install git
   ```

### Required Accounts & API Keys

1. **Azure Cognitive Services**
   - Sign up at: https://portal.azure.com
   - Create Speech Service resource
   - Note: Speech Key and Region

2. **OpenAI API**
   - Sign up at: https://platform.openai.com
   - Generate API key
   - Ensure sufficient credits

3. **Microsoft 365**
   - Azure AD App Registration
   - Required permissions:
     - Mail.Read, Mail.Send
     - Calendars.ReadWrite
     - Files.ReadWrite.All
     - Sites.Read.All
   - Note: Client ID, Client Secret, Tenant ID

---

## System Requirements

### Minimum Requirements

- **CPU**: 4 cores
- **RAM**: 8 GB
- **Storage**: 50 GB SSD
- **Network**: 100 Mbps
- **OS**: Ubuntu 20.04+ or RHEL 8+

### Recommended for Production

- **CPU**: 8 cores
- **RAM**: 16 GB
- **Storage**: 200 GB SSD (RAID 1)
- **Network**: 1 Gbps
- **OS**: Ubuntu 22.04 LTS
- **Backup**: Daily automated backups

### Network Ports

| Port | Service | Protocol | Purpose |
|------|---------|----------|---------|
| 3000 | Main App | HTTP/WS | API & WebSocket |
| 5678 | n8n | HTTP | Workflow automation |
| 8000 | ChromaDB | HTTP | Vector database |
| 8001 | Outlook MCP | HTTP | Outlook integration |
| 8002 | SharePoint MCP | HTTP | SharePoint integration |
| 8003 | OneDrive MCP | HTTP | OneDrive integration |
| 443 | HTTPS | HTTPS | Secure access (via reverse proxy) |

---

## Installation Steps

### Step 1: Clone Repository

```bash
# Create installation directory
sudo mkdir -p /opt/ai-avatar-agent
cd /opt/ai-avatar-agent

# Clone repository
git clone <repository-url> .

# Set permissions
sudo chown -R $USER:$USER /opt/ai-avatar-agent
```

### Step 2: Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Verify installation
npm --version
node --version
docker --version
docker-compose --version
```

### Step 3: Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit configuration
nano .env
```

**Required Environment Variables**:

```bash
# Server Configuration
PORT=3000
NODE_ENV=production

# Azure Cognitive Services
AZURE_SPEECH_KEY=your_azure_speech_key_here
AZURE_SPEECH_REGION=eastus

# OpenAI Configuration
OPENAI_API_KEY=sk-your_openai_key_here
OPENAI_MODEL=gpt-4-turbo-preview

# Vector Database
CHROMA_HOST=chromadb
CHROMA_PORT=8000

# n8n Configuration
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_API_KEY=your_n8n_api_key_here

# Microsoft MCP Configuration
MICROSOFT_CLIENT_ID=your_client_id_here
MICROSOFT_CLIENT_SECRET=your_client_secret_here
MICROSOFT_TENANT_ID=your_tenant_id_here

# MCP Endpoints
OUTLOOK_MCP_ENDPOINT=http://outlook-mcp:8001
SHAREPOINT_MCP_ENDPOINT=http://sharepoint-mcp:8002
ONEDRIVE_MCP_ENDPOINT=http://onedrive-mcp:8003

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com

# Logging
LOG_LEVEL=info
```

### Step 4: Build Docker Images

```bash
# Build all services
docker-compose build

# Verify images
docker images | grep n8n-agent
```

### Step 5: Initialize Persistent Storage

```bash
# Create data directories
mkdir -p chroma_data
mkdir -p n8n_data
mkdir -p logs

# Set permissions
chmod -R 755 chroma_data n8n_data logs
```

### Step 6: Start Services

```bash
# Start all services
docker-compose up -d

# Verify services are running
docker-compose ps

# Check logs
docker-compose logs -f
```

### Step 7: Verify Installation

```bash
# Test main application
curl http://localhost:3000/health

# Test ChromaDB
curl http://localhost:8000/api/v1/heartbeat

# Test n8n
curl http://localhost:5678/healthz

# Test MCP services
curl http://localhost:8001/health
curl http://localhost:8002/health
curl http://localhost:8003/health
```

Expected responses: `{"status":"healthy"}` or similar

---

## Configuration

### n8n Setup

1. **Access n8n**:
   ```
   http://your-server-ip:5678
   ```

2. **Initial Login**:
   - Default username: `admin`
   - Default password: `admin`
   - **Change immediately after first login**

3. **Import Workflows**:
   - Navigate to: Workflows → Import from File
   - Import files from: `n8n-workflows/`

4. **Configure Credentials**:
   - Settings → Credentials
   - Add credentials for:
     - OpenAI
     - Microsoft Graph
     - Email (for notifications)

### Reverse Proxy (Nginx)

**Install Nginx**:
```bash
sudo apt-get install nginx
```

**Create configuration**:
```bash
sudo nano /etc/nginx/sites-available/ai-avatar-agent
```

**Nginx Configuration**:
```nginx
upstream agent_backend {
    server localhost:3000;
}

server {
    listen 80;
    server_name yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options SAMEORIGIN;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # Proxy Settings
    location / {
        proxy_pass http://agent_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket Support
    location /ws {
        proxy_pass http://agent_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Static Files
    location /static {
        alias /opt/ai-avatar-agent/frontend;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

**Enable configuration**:
```bash
sudo ln -s /etc/nginx/sites-available/ai-avatar-agent /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Network Setup

### Firewall Configuration

**UFW (Ubuntu)**:
```bash
# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow application ports (if needed externally)
sudo ufw allow 3000/tcp
sudo ufw allow 5678/tcp

# Enable firewall
sudo ufw enable
sudo ufw status
```

**Firewalld (RHEL)**:
```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --permanent --add-port=5678/tcp
sudo firewall-cmd --reload
```

### DNS Configuration

Point your domain to your server:
```
A Record: yourdomain.com → your-server-ip
CNAME: www.yourdomain.com → yourdomain.com
```

---

## SSL/TLS Configuration

### Option 1: Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run

# Auto-renewal cron job (already configured by certbot)
sudo systemctl status certbot.timer
```

### Option 2: Self-Signed Certificate (Development)

```bash
# Generate certificate
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/selfsigned.key \
  -out /etc/ssl/certs/selfsigned.crt

# Update Nginx configuration to use self-signed cert
ssl_certificate /etc/ssl/certs/selfsigned.crt;
ssl_certificate_key /etc/ssl/private/selfsigned.key;
```

---

## Backup & Recovery

### Automated Backup Script

Create backup script:
```bash
sudo nano /opt/ai-avatar-agent/backup.sh
```

```bash
#!/bin/bash

BACKUP_DIR="/backup/ai-avatar-agent"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup ChromaDB data
tar -czf $BACKUP_DIR/chroma_$DATE.tar.gz /opt/ai-avatar-agent/chroma_data

# Backup n8n workflows
tar -czf $BACKUP_DIR/n8n_$DATE.tar.gz /opt/ai-avatar-agent/n8n_data

# Backup environment configuration
cp /opt/ai-avatar-agent/.env $BACKUP_DIR/env_$DATE

# Remove backups older than 30 days
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
```

**Make executable and schedule**:
```bash
chmod +x /opt/ai-avatar-agent/backup.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add line:
0 2 * * * /opt/ai-avatar-agent/backup.sh >> /var/log/agent-backup.log 2>&1
```

### Recovery Procedure

```bash
# Stop services
docker-compose down

# Restore ChromaDB
tar -xzf /backup/ai-avatar-agent/chroma_YYYYMMDD_HHMMSS.tar.gz -C /

# Restore n8n
tar -xzf /backup/ai-avatar-agent/n8n_YYYYMMDD_HHMMSS.tar.gz -C /

# Restore environment
cp /backup/ai-avatar-agent/env_YYYYMMDD /opt/ai-avatar-agent/.env

# Restart services
docker-compose up -d
```

---

## Monitoring & Maintenance

### Health Monitoring Script

```bash
#!/bin/bash

# Check main app
curl -sf http://localhost:3000/health || echo "Main app is down!"

# Check ChromaDB
curl -sf http://localhost:8000/api/v1/heartbeat || echo "ChromaDB is down!"

# Check n8n
curl -sf http://localhost:5678/healthz || echo "n8n is down!"

# Check disk space
df -h | grep -E '^(/dev/)' | awk '{ if ($5+0 > 80) print "Warning: " $0 }'

# Check memory usage
free -m | awk 'NR==2{printf "Memory Usage: %s/%sMB (%.2f%%)\n", $3,$2,$3*100/$2 }'
```

### Log Management

**View logs**:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f agent-app

# Application logs
tail -f logs/combined.log
tail -f logs/error.log
```

**Log rotation** (logrotate):
```bash
sudo nano /etc/logrotate.d/ai-avatar-agent
```

```
/opt/ai-avatar-agent/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 root root
    sharedscripts
}
```

### Updates

**Update application**:
```bash
cd /opt/ai-avatar-agent

# Backup current state
./backup.sh

# Pull latest changes
git pull origin main

# Rebuild containers
docker-compose build

# Restart services
docker-compose down
docker-compose up -d

# Verify
docker-compose ps
curl http://localhost:3000/health
```

---

## Troubleshooting

### Services Won't Start

```bash
# Check Docker status
sudo systemctl status docker

# Check logs
docker-compose logs

# Check port conflicts
sudo netstat -tulpn | grep -E ':(3000|5678|8000|8001|8002|8003)'

# Restart Docker
sudo systemctl restart docker
docker-compose down
docker-compose up -d
```

### Database Connection Issues

```bash
# Check ChromaDB
docker-compose logs chromadb

# Test connection
curl http://localhost:8000/api/v1/heartbeat

# Restart ChromaDB
docker-compose restart chromadb
```

### High Memory Usage

```bash
# Check container stats
docker stats

# Increase Docker memory limit (if needed)
# Edit /etc/docker/daemon.json
{
  "default-ulimits": {
    "memlock": {
      "Hard": -1,
      "Name": "memlock",
      "Soft": -1
    }
  }
}

# Restart Docker
sudo systemctl restart docker
```

### API Key Issues

```bash
# Verify environment variables
docker-compose exec agent-app env | grep -E '(AZURE|OPENAI|MICROSOFT)'

# Update .env and restart
docker-compose down
docker-compose up -d
```

---

## Security Best Practices

1. **Change default passwords** immediately
2. **Use strong API keys** and rotate regularly
3. **Enable firewall** and restrict access
4. **Use HTTPS** for all external access
5. **Regular updates** of system and dependencies
6. **Monitor logs** for suspicious activity
7. **Implement rate limiting** on public endpoints
8. **Regular backups** with tested recovery procedures
9. **Network segmentation** if possible
10. **Security audits** periodically

---

## Support & Maintenance

### Maintenance Schedule

- **Daily**: Automated backups, log review
- **Weekly**: Health check, disk space review
- **Monthly**: Security updates, dependency updates
- **Quarterly**: Full system audit, performance review

### Support Contacts

- Technical Issues: support@yourdomain.com
- Security Issues: security@yourdomain.com
- Emergency Hotline: +1-XXX-XXX-XXXX

---

## Appendix

### Quick Reference Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Restart service
docker-compose restart agent-app

# Check status
docker-compose ps

# Access container
docker-compose exec agent-app bash

# Rebuild
docker-compose build
docker-compose up -d
```

### Environment Variables Reference

See `.env.example` for complete list of configuration options.

### Port Reference

See [Network Ports](#network-ports) section above.
