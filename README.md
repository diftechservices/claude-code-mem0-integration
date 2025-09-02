# Claude Code Mem0 Integration

A powerful memory integration system for Claude Code that provides persistent context across sessions, reducing token usage while improving response quality.

## 🚀 Features

- **Persistent Memory**: Remember conversations, decisions, and preferences across Claude Code sessions
- **Multi-Project Support**: Isolated context per project with shared global preferences
- **Hybrid Architecture**: Supports both Mem0 cloud and local storage (Qdrant + Redis)
- **Structured Tagging**: Organized memory with type, category, and sensitivity classification
- **Zero-Config Setup**: Automated installation and configuration
- **Security-First**: Built-in data classification to protect sensitive information

## 📋 Prerequisites

- **Node.js** 18+ 
- **Docker** and **Docker Compose**
- **Claude Code** installed and configured

## 🛠️ Quick Start

### 1. Clone or Download

```bash
cd ~/Projects
git clone <repository-url> claude-code-mem0-integration
cd claude-code-mem0-integration
```

### 2. Run Installation

```bash
./install.sh
```

This script will:
- ✅ Check prerequisites
- ✅ Install NPM dependencies  
- ✅ Start Docker services (Qdrant + Redis)
- ✅ Initialize the memory system
- ✅ Run integration tests

### 3. Configure Preferences

```bash
# Set your global Claude Code preferences
npx ts-node scripts/claude-memory-helpers.ts store-preferences '{
  "communicationStyle": "concise",
  "codeStyle": "consistent patterns",
  "toolSelection": "best tool for the job",
  "security": "never store secrets in memory"
}'
```

### 4. Review Sample Preferences

The installation automatically sets up sample preferences based on best practices:

```bash
# View your current preferences
npx ts-node scripts/recall-project-context.ts preferences

# View example commands
cat examples/sample-global-instructions.json
```

### 5. Test Context Retrieval

```bash
# Retrieve project context
npx ts-node scripts/recall-project-context.ts

# Get session context for Claude Code
npx ts-node scripts/recall-project-context.ts session
```

## 🏗️ Architecture

### Hybrid Storage
- **Cloud Mode**: Uses Mem0 cloud API (requires API key)
- **Local Mode**: Uses Qdrant (vectors) + Redis (caching) when no API key provided
- **Automatic Fallback**: Gracefully switches to local if cloud fails

### Memory Organization
```
Global Context (shared across projects):
├── User preferences and instructions
├── Coding patterns that work well
└── Communication preferences

Project Context (isolated per directory):
├── Architecture decisions
├── Recent conversations  
├── Project-specific patterns
└── Technical context
```

### Data Classification
- **Public**: Architecture patterns, coding decisions (✅ sent to Claude)
- **Personal**: User preferences, communication style (✅ sent to Claude)  
- **Internal**: Business logic, API details (❌ never sent to Claude)
- **Confidential**: Company names, user data (❌ never sent to Claude)

## 📂 Project Structure

```
claude-code-mem0-integration/
├── src/
│   ├── memory/
│   │   └── mem0-client.ts           # Core memory client
│   └── types/
│       └── memory-types.ts          # TypeScript interfaces
├── scripts/
│   ├── claude-memory-helpers.ts     # Memory management utilities
│   ├── recall-project-context.ts    # Context retrieval
│   └── test-integration.ts          # Integration testing
├── docker-compose.yml               # Infrastructure stack
├── install.sh                       # Automated setup
└── README.md                        # This file
```

## 🔧 Usage

### Store Information
```bash
# Store project decisions
npx ts-node scripts/claude-memory-helpers.ts store-info \
  "Decided to use TypeScript for type safety" \
  "architecture"

# Store conversation summary
npx ts-node scripts/claude-memory-helpers.ts store-conversation \
  "Discussed API integration patterns" \
  "api-design"

# Store coding patterns
npx ts-node scripts/claude-memory-helpers.ts store-pattern \
  "Always use dependency injection for testability" \
  "Design pattern that improves maintainability"
```

### Retrieve Context
```bash
# Get project context
npx ts-node scripts/recall-project-context.ts "authentication"

# Get global preferences  
npx ts-node scripts/recall-project-context.ts preferences

# Get full session context
npx ts-node scripts/recall-project-context.ts session
```

### Initialize New Projects
```bash
cd /path/to/new/project
npx ts-node /path/to/claude-code-mem0-integration/scripts/claude-memory-helpers.ts init
```

## ⚙️ Configuration

### Environment Variables (.env)
```bash
# Mem0 Configuration  
MEM0_API_KEY=                    # Leave empty for local mode
MEM0_USE_CLOUD=false

# Vector Database (Qdrant)
QDRANT_HOST=localhost
QDRANT_PORT=6333
QDRANT_COLLECTION=claude_code_memory

# Redis Cache
REDIS_MEM0_HOST=localhost  
REDIS_MEM0_PORT=6380

# Optional: Slack Integration
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

### Claude Code Permissions
Add to your `.claude/settings.local.json`:
```json
{
  "permissions": {
    "allow": [
      "Bash(npx ts-node:*)",
      "WebFetch(domain:hooks.slack.com)"
    ]
  }
}
```

## 🐳 Docker Services

### Start Services
```bash
npm run start:docker
# or
docker-compose up -d
```

### Stop Services  
```bash
npm run stop:docker
# or
docker-compose down
```

### Clean All Data
```bash
npm run clean  # Removes containers, volumes, and node_modules
```

## 🧪 Testing

```bash
# Run integration tests
npm run test:integration

# Health check
npx ts-node scripts/test-integration.ts
```

## 📊 Monitoring

### Health Check
```bash
npx ts-node -e "
import Mem0Client from './src/memory/mem0-client';
const memory = new Mem0Client();
memory.initialize().then(() => memory.healthCheck()).then(console.log);
"
```

### View Logs
```bash
# Docker service logs
docker-compose logs -f

# Qdrant logs
docker-compose logs qdrant

# Redis logs  
docker-compose logs redis-mem0
```

## 🤖 Claude Code Automation

### How to Prompt Claude Code for Automatic Setup

Once installed, you can ask Claude Code to use this memory system automatically:

```
"Please use the mem0 integration to retrieve my preferences and project context before we start coding."
```

Or more specifically:
```
"Run the recall-project-context script to get my session context, then proceed with my request."
```

### Sample Claude Code Instructions

Copy this prompt to teach Claude Code about your memory system:

```
I have a mem0 integration system installed. Here's how to use it:

1. At session start: Run 'npx ts-node scripts/recall-project-context.ts session' to get my preferences and project context

2. During our work: Store important decisions using 'npx ts-node scripts/claude-memory-helpers.ts store-info "decision details" "category"'

3. For preferences: Use 'npx ts-node scripts/recall-project-context.ts preferences' to remember my working style

4. At session end: Store a summary using 'npx ts-node scripts/claude-memory-helpers.ts store-conversation "session summary" "topic"'

Please proactively use this system to maintain context continuity across our sessions.
```

## 🔄 Integration with Claude Code

### Automatic Session Startup
Add this to your Claude Code workflow:
```bash
# Retrieve full session context (preferences + recent project context)
npx ts-node scripts/recall-project-context.ts session

# Or get specific context
npx ts-node scripts/recall-project-context.ts "authentication patterns"
```

### During Sessions
Store important decisions:
```bash
npx ts-node scripts/claude-memory-helpers.ts store-info \
  "Architecture decision details" \
  "category" \
  "decision" \
  "public"
```

### At Session End
Store conversation summary:
```bash
npx ts-node scripts/claude-memory-helpers.ts store-conversation \
  "Summary of what we accomplished" \
  "session-summary"
```

### Advanced Usage
```bash
# Store coding patterns that work well
npx ts-node scripts/claude-memory-helpers.ts store-pattern \
  "Always use dependency injection" \
  "Makes code more testable"

# Get context for specific topics
npx ts-node scripts/recall-project-context.ts "database design"
```

## 🛡️ Security & Privacy

- **No Secrets**: Never store API keys, passwords, or sensitive data
- **Data Classification**: All memories tagged with sensitivity levels
- **Local Storage**: Option to keep all data local (no cloud dependencies)
- **Project Isolation**: Technical context isolated per project directory

## 🔧 Troubleshooting

### Docker Issues
```bash
# Restart services
docker-compose restart

# Check service status
docker-compose ps

# View service logs
docker-compose logs
```

### Connection Issues
```bash
# Test Qdrant
curl http://localhost:6333/collections

# Test Redis
redis-cli -h localhost -p 6380 ping
```

### Memory Issues
```bash
# Clear all cached data
npx ts-node -e "
import Redis from 'ioredis';
const redis = new Redis({host: 'localhost', port: 6380});
redis.flushall().then(() => console.log('Cache cleared'));
"
```

## 📈 Benefits

### Token Efficiency
- **80-90% reduction** in context tokens for complex sessions
- **Targeted retrieval** instead of full conversation history
- **Compressed memories** vs. raw conversation logs

### Response Quality  
- **Persistent memory** of your preferences across sessions
- **Decision continuity** prevents contradictory advice
- **Pattern recognition** builds on successful approaches
- **Focused context** improves relevance

### Workflow Enhancement
- **No re-explaining** preferences or project context
- **Consistent responses** aligned with your working style  
- **Automatic context** for complex multi-session projects
- **Institutional memory** that grows over time

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

- **Issues**: [GitHub Issues](repository-url/issues)
- **Documentation**: This README
- **Health Check**: `npm run test:integration`

---

**Made with ❤️ for the Claude Code community**