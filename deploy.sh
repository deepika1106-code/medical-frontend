#!/bin/bash

# Medical Bill Transparency - Production Deployment Script
# This script helps deploy the application to production

set -e

echo "🚀 Starting Medical Bill Transparency Deployment"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi

    print_success "Docker and Docker Compose are installed"
}

# Create necessary directories
create_directories() {
    print_status "Creating necessary directories..."

    mkdir -p data
    mkdir -p uploads
    mkdir -p logs
    mkdir -p ssl

    print_success "Directories created"
}

# Check environment configuration
check_env() {
    if [ ! -f ".env" ]; then
        print_warning ".env file not found. Creating from template..."
        if [ -f ".env.production" ]; then
            cp .env.production .env
            print_warning "Please update .env with your production values before deploying!"
            print_warning "Especially: JWT_SECRET, CORS_ORIGIN, and any SSL certificates"
            read -p "Press Enter to continue after updating .env..."
        else
            print_error ".env.production template not found!"
            exit 1
        fi
    fi

    print_success "Environment configuration found"
}

# Build and start services
deploy_services() {
    print_status "Building and starting services..."

    # Stop any existing containers
    docker-compose down || true

    # Build and start services
    docker-compose up --build -d

    print_success "Services deployed successfully"
}

# Wait for services to be healthy
wait_for_health() {
    print_status "Waiting for services to be healthy..."

    max_attempts=30
    attempt=1

    while [ $attempt -le $max_attempts ]; do
        if docker-compose ps | grep -q "Up"; then
            # Check health endpoint
            if curl -f http://localhost/health &> /dev/null; then
                print_success "Application is healthy!"
                return 0
            fi
        fi

        print_status "Waiting... (attempt $attempt/$max_attempts)"
        sleep 10
        ((attempt++))
    done

    print_error "Application failed to become healthy within expected time"
    docker-compose logs
    exit 1
}

# Show deployment status
show_status() {
    print_success "Deployment completed successfully!"
    echo ""
    echo "📊 Deployment Status:"
    echo "===================="
    docker-compose ps
    echo ""
    echo "🌐 Application URLs:"
    echo "===================="
    echo "• Frontend: http://localhost"
    echo "• API: http://localhost/api"
    echo "• Health Check: http://localhost/health"
    echo ""
    echo "📝 Useful Commands:"
    echo "=================="
    echo "• View logs: docker-compose logs -f"
    echo "• Stop services: docker-compose down"
    echo "• Restart services: docker-compose restart"
    echo "• Update deployment: docker-compose up --build -d"
    echo ""
    print_warning "Remember to:"
    print_warning "1. Update .env with production secrets"
    print_warning "2. Configure SSL certificates in ./ssl/"
    print_warning "3. Update CORS_ORIGIN in .env to your domain"
    print_warning "4. Set up proper firewall rules"
    print_warning "5. Configure log rotation for ./logs/"
}

# Main deployment function
main() {
    echo "🏥 Medical Bill Transparency - Production Deployment"
    echo "=================================================="

    check_docker
    create_directories
    check_env
    deploy_services
    wait_for_health
    show_status

    print_success "🎉 Deployment completed successfully!"
}

# Handle command line arguments
case "${1:-}" in
    "stop")
        print_status "Stopping services..."
        docker-compose down
        print_success "Services stopped"
        ;;
    "restart")
        print_status "Restarting services..."
        docker-compose restart
        print_success "Services restarted"
        ;;
    "logs")
        docker-compose logs -f
        ;;
    "status")
        docker-compose ps
        ;;
    "update")
        print_status "Updating deployment..."
        docker-compose pull
        docker-compose up --build -d
        wait_for_health
        print_success "Deployment updated"
        ;;
    *)
        main
        ;;
esac