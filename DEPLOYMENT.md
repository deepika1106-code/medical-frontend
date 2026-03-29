# Medical Bill Transparency - Production Deployment Guide

A comprehensive medical bill transparency platform with premium UI, secure authentication, and production-ready deployment.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- Git

### One-Command Deployment
```bash
# Clone and deploy
git clone <your-repo-url>
cd medical-frontend
cp .env.production .env
# Edit .env with your production values
./deploy.sh
```

## 📋 Features

### Frontend
- ⚡ React 18 with modern hooks
- 🎨 Premium dark UI with Tailwind CSS
- ✨ Smooth animations with Framer Motion
- 📱 Fully responsive design
- 🔐 JWT-based authentication
- 📊 Interactive charts and dashboards
- 🤖 AI-powered bill analysis and chat

### Backend
- 🟢 Express.js API server
- 🗄️ SQLite database with proper schema
- 🔒 Secure JWT authentication
- 📁 File upload with validation
- 🛡️ Security middleware (helmet, rate limiting, CORS)
- 📝 Comprehensive logging
- ❤️ Health checks and monitoring

### Production Features
- 🐳 Docker containerization
- 🌐 Nginx reverse proxy with SSL
- 🔄 Auto-restart and health checks
- 📈 Performance optimization
- 🛡️ Security hardening
- 📊 Request monitoring

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Nginx Proxy   │    │   React App     │    │   Express API   │
│   (Port 80/443) │◄──►│   (Port 3000)   │◄──►│   (Port 8080)   │
│                 │    │                 │    │                 │
│ • SSL Termination│    │ • Dashboard     │    │ • REST API      │
│ • Load Balancing │    │ • Bill Upload   │    │ • JWT Auth      │
│ • Static Files   │    │ • Chat Interface│    │ • SQLite DB     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📁 Project Structure

```
medical-frontend/
├── src/
│   ├── components/     # Reusable UI components
│   ├── pages/         # Main application pages
│   ├── services/      # API client and utilities
│   └── App.js         # Main application component
├── public/            # Static assets
├── server.js          # Express backend server
├── Dockerfile         # Container build configuration
├── docker-compose.yml # Multi-service orchestration
├── nginx.conf         # Reverse proxy configuration
├── deploy.sh          # Deployment automation script
└── .env.production    # Production environment template
```

## 🔧 Configuration

### Environment Variables

Copy `.env.production` to `.env` and configure:

```bash
# Server
NODE_ENV=production
PORT=8080
HOST=0.0.0.0

# Database
DATABASE_URL=sqlite:///./data/medical-bills.db

# Security
JWT_SECRET=your-super-secure-jwt-secret-key
CORS_ORIGIN=https://yourdomain.com

# Performance
RATE_LIMIT_MAX_REQUESTS=100
COMPRESSION_LEVEL=6
```

### SSL Certificates

For HTTPS support, place your certificates in `./ssl/`:
- `cert.pem` - SSL certificate
- `key.pem` - Private key

## 🚀 Deployment

### Automated Deployment
```bash
# Deploy all services
./deploy.sh

# Check status
./deploy.sh status

# View logs
./deploy.sh logs

# Restart services
./deploy.sh restart

# Stop services
./deploy.sh stop

# Update deployment
./deploy.sh update
```

### Manual Deployment
```bash
# Build and start services
docker-compose up --build -d

# Check health
curl http://localhost/health

# View logs
docker-compose logs -f app
```

## 🔍 Monitoring

### Health Checks
- Application: `http://localhost/health`
- Database connectivity included in health check
- Container health checks configured

### Logs
```bash
# Application logs
docker-compose logs -f app

# Nginx logs
docker-compose logs -f nginx

# All logs
docker-compose logs -f
```

### Metrics
- Request/response metrics available at `/metrics` (when enabled)
- Nginx access logs for traffic analysis
- Application logs with structured JSON format

## 🔒 Security

### Implemented Security Measures
- **Authentication**: JWT tokens with secure storage
- **Authorization**: Role-based access control
- **Input Validation**: Comprehensive input sanitization
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS**: Configured for allowed origins only
- **Security Headers**: Helmet.js for security headers
- **File Upload**: Secure file handling with validation
- **SSL/TLS**: HTTPS with modern cipher suites

### Security Checklist
- [ ] Change default JWT secret
- [ ] Configure CORS_ORIGIN for your domain
- [ ] Set up SSL certificates
- [ ] Configure firewall rules
- [ ] Enable log rotation
- [ ] Set up monitoring alerts
- [ ] Regular security updates

## 📊 Performance

### Optimization Features
- **Compression**: Gzip compression for responses
- **Caching**: Static asset caching with proper headers
- **Database**: Optimized queries with indexes
- **Bundle**: Code splitting and lazy loading
- **Images**: Optimized image loading and caching

### Performance Monitoring
- Response times logged
- Database query performance
- Memory usage monitoring
- Cache hit rates

## 🔄 Backup & Recovery

### Database Backup
```bash
# Backup SQLite database
docker-compose exec app sqlite3 /app/data/medical-bills.db .dump > backup.sql

# Restore from backup
docker-compose exec -T app sqlite3 /app/data/medical-bills.db < backup.sql
```

### File Backups
```bash
# Backup uploaded files
docker-compose exec app tar -czf /tmp/uploads-backup.tar.gz /app/uploads
docker cp $(docker-compose ps -q app):/tmp/uploads-backup.tar.gz .
```

## 🐛 Troubleshooting

### Common Issues

**Application won't start**
```bash
# Check logs
docker-compose logs app

# Check environment variables
docker-compose exec app env

# Verify database file
docker-compose exec app ls -la /app/data/
```

**Database connection issues**
```bash
# Check database file permissions
docker-compose exec app ls -la /app/data/medical-bills.db

# Verify database integrity
docker-compose exec app sqlite3 /app/data/medical-bills.db "PRAGMA integrity_check;"
```

**SSL certificate issues**
```bash
# Check certificate files
ls -la ssl/

# Verify certificate
openssl x509 -in ssl/cert.pem -text -noout
```

### Debug Mode
```bash
# Run with debug logging
NODE_ENV=development docker-compose up --build
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Bill Management
- `GET /api/bills` - List user bills
- `POST /api/bills` - Upload new bill
- `GET /api/bills/:id` - Get specific bill
- `PUT /api/bills/:id` - Update bill
- `DELETE /api/bills/:id` - Delete bill

### Analysis Features
- `POST /api/analyze` - Analyze bill content
- `POST /api/compare` - Compare multiple bills
- `POST /api/predict` - Cost prediction

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the troubleshooting section above
- Review the logs for error details
- Ensure all environment variables are set correctly
- Verify Docker and Docker Compose versions

---

**Happy deploying! 🎉**