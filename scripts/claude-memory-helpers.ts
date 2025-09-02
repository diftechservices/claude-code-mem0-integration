import Mem0Client from '../src/memory/mem0-client';
import { MemoryType, MemoryCategory, SensitivityLevel, ClaudeCodePreferences } from '../src/types/memory-types';
import path from 'path';

const memory = new Mem0Client();

/**
 * Get project namespace from current directory
 */
function getProjectNamespace(): string {
  const cwd = process.cwd();
  const projectName = path.basename(cwd).toLowerCase();
  return `claude-code-project-${projectName}`;
}

/**
 * Store important project information for Claude Code to reference
 */
export async function storeProjectInfo(
  info: string, 
  category: MemoryCategory, 
  type: MemoryType = 'decision',
  sensitivity: SensitivityLevel = 'public'
): Promise<void> {
  await memory.initialize();
  
  await memory.add(
    info,
    getProjectNamespace(),
    {
      type,
      category,
      sensitivity,
      timestamp: new Date().toISOString()
    }
  );
  
  console.log(`📝 Stored ${type}/${category} info in mem0`);
  await memory.disconnect();
}

/**
 * Store user preferences for Claude Code (global across all projects)
 */
export async function storeUserPreferences(preferences: Partial<ClaudeCodePreferences>): Promise<void> {
  await memory.initialize();
  
  const updatedPrefs = {
    ...preferences,
    timestamp: new Date().toISOString()
  };
  
  await memory.saveContext('claude-code-preferences', updatedPrefs);
  
  console.log('📝 Stored global user preferences in mem0');
  await memory.disconnect();
}

/**
 * Get project context for Claude Code
 */
export async function getProjectContext(): Promise<any> {
  await memory.initialize();
  
  const globalPreferences = await memory.getContext('claude-code-preferences');
  const projectMemories = await memory.search('project architecture decisions', getProjectNamespace(), 5);
  
  await memory.disconnect();
  
  return {
    globalPreferences,
    projectMemories,
    projectNamespace: getProjectNamespace()
  };
}

/**
 * Store coding patterns that work well
 */
export async function storeCodingPattern(pattern: string, description: string): Promise<void> {
  await memory.initialize();
  
  await memory.saveContext(`coding-pattern-${Date.now()}`, {
    pattern,
    description,
    type: 'coding-pattern',
    effective: true,
    timestamp: new Date().toISOString()
  });
  
  console.log('📝 Stored coding pattern in mem0');
  await memory.disconnect();
}

/**
 * Store conversation summary for context continuity
 */
export async function storeConversationSummary(
  summary: string, 
  topic: string,
  sensitivity: SensitivityLevel = 'public'
): Promise<void> {
  await memory.initialize();
  
  await memory.add(
    summary,
    getProjectNamespace(),
    {
      type: 'conversation',
      category: topic,
      sensitivity,
      timestamp: new Date().toISOString()
    }
  );
  
  console.log(`📝 Stored conversation summary about ${topic}`);
  await memory.disconnect();
}

/**
 * Initialize Claude Code memory system for a new project
 */
export async function initializeProject(): Promise<void> {
  await memory.initialize();
  
  // Store initial project setup
  await memory.add(
    `Project initialized with Claude Code mem0 integration in ${process.cwd()}`,
    getProjectNamespace(),
    {
      type: 'architecture',
      category: 'initialization',
      sensitivity: 'public',
      timestamp: new Date().toISOString()
    }
  );
  
  console.log(`🚀 Initialized Claude Code memory for project: ${getProjectNamespace()}`);
  await memory.disconnect();
}

// CLI interface
if (require.main === module) {
  const [,, command, ...args] = process.argv;
  
  switch (command) {
    case 'store-info':
      storeProjectInfo(args[0], args[1] || 'general');
      break;
    case 'store-preferences':
      storeUserPreferences(JSON.parse(args[0]));
      break;
    case 'get-context':
      getProjectContext().then(ctx => console.log(JSON.stringify(ctx, null, 2)));
      break;
    case 'store-pattern':
      storeCodingPattern(args[0], args[1] || 'Effective coding pattern');
      break;
    case 'init':
      initializeProject();
      break;
    case 'store-conversation':
      storeConversationSummary(args[0], args[1] || 'general');
      break;
    default:
      console.log('Available commands: store-info, store-preferences, get-context, store-pattern, init, store-conversation');
  }
}