#!/bin/bash

# Claude Code Mem0 Integration Setup Script
# This script sets up the memory integration system for Claude Code

set -e

echo "🚀 Claude Code Mem0 Integration Setup"
echo "===================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${BLUE}Checking prerequisites...${NC}"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not available. Please install Docker Compose.${NC}"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version 18 or higher is required. Current version: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Prerequisites check passed${NC}"

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 Creating .env file from template...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✅ Created .env file. Please review and update as needed.${NC}"
else
    echo -e "${BLUE}ℹ️  .env file already exists${NC}"
fi

# Install NPM dependencies
echo -e "${BLUE}📦 Installing NPM dependencies...${NC}"
npm install

# Start Docker services
echo -e "${BLUE}🐳 Starting Docker services (Qdrant + Redis)...${NC}"
if command -v docker-compose &> /dev/null; then
    docker-compose up -d
else
    docker compose up -d
fi

# Wait for services to be ready
echo -e "${BLUE}⏳ Waiting for services to be ready...${NC}"
sleep 10

# Test the installation
echo -e "${BLUE}🧪 Testing installation...${NC}"
npm run test:integration

# Initialize the system
echo -e "${BLUE}🔧 Initializing mem0 system...${NC}"
npx ts-node scripts/claude-memory-helpers.ts init

# Setup sample preferences
echo -e "${BLUE}📝 Setting up sample preferences...${NC}"
npx ts-node scripts/setup-sample-preferences.ts

echo -e "${GREEN}"
echo "✅ Installation completed successfully!"
echo ""
echo "🎉 Claude Code Mem0 Integration is ready to use!"
echo ""
echo "Next steps:"
echo "1. Review and update .env file if needed"
echo "2. Configure your Claude Code preferences:"
echo "   npx ts-node scripts/claude-memory-helpers.ts store-preferences '{\"communicationStyle\":\"concise\"}'"
echo "3. Test context retrieval:"
echo "   npx ts-node scripts/recall-project-context.ts"
echo ""
echo "📚 Documentation: README.md"
echo "🔍 Health check: npm run test:integration"
echo "🛑 Stop services: npm run stop:docker"
echo -e "${NC}"