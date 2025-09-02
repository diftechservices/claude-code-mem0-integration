import Mem0Client from '../src/memory/mem0-client';
import path from 'path';

/**
 * Get project namespace from current directory
 */
function getProjectNamespace(): string {
  const cwd = process.cwd();
  const projectName = path.basename(cwd).toLowerCase();
  return `claude-code-project-${projectName}`;
}

/**
 * Retrieves relevant project context from mem0 for Claude Code
 */
export async function recallProjectContext(query: string = 'project context'): Promise<string> {
  const memory = new Mem0Client();
  
  try {
    await memory.initialize();
    
    // Search for relevant context in the current project
    const results = await memory.search(query, getProjectNamespace(), 10);
    
    if (results.length === 0) {
      return 'No previous context found in mem0.';
    }

    // Format the context for Claude Code
    const contextSummary = results.map((result, index) => {
      return `## Memory ${index + 1} (Score: ${result.score?.toFixed(2) || 'N/A'})\n${result.memory}`;
    }).join('\n\n');

    return `# Project Context from mem0\n\n**Project:** ${getProjectNamespace()}\n**Query:** ${query}\n\n${contextSummary}`;
    
  } catch (error) {
    console.error('Failed to recall context from mem0:', error);
    return 'Failed to retrieve context from mem0.';
  } finally {
    await memory.disconnect();
  }
}

/**
 * Get global preferences for Claude Code
 */
export async function recallGlobalPreferences(): Promise<string> {
  const memory = new Mem0Client();
  
  try {
    await memory.initialize();
    
    const preferences = await memory.getContext('claude-code-preferences');
    
    if (!preferences) {
      return 'No global preferences found. Run setup to configure.';
    }

    return `# Global Claude Code Preferences\n\n${JSON.stringify(preferences, null, 2)}`;
    
  } catch (error) {
    console.error('Failed to recall preferences from mem0:', error);
    return 'Failed to retrieve preferences from mem0.';
  } finally {
    await memory.disconnect();
  }
}

/**
 * Get comprehensive context for Claude Code session startup
 */
export async function getSessionContext(): Promise<string> {
  const memory = new Mem0Client();
  
  try {
    await memory.initialize();
    
    // Get global preferences
    const preferences = await memory.getContext('claude-code-preferences');
    
    // Get recent project memories
    const projectMemories = await memory.search('recent decisions architecture', getProjectNamespace(), 5);
    
    let context = `# Claude Code Session Context\n\n`;
    context += `**Project:** ${getProjectNamespace()}\n`;
    context += `**Timestamp:** ${new Date().toISOString()}\n\n`;
    
    if (preferences) {
      context += `## Global Preferences\n\n`;
      context += `- **Communication:** ${preferences.communicationStyle || 'Not set'}\n`;
      context += `- **Code Style:** ${preferences.codeStyle || 'Not set'}\n`;
      context += `- **Tool Selection:** ${preferences.toolSelection || 'Not set'}\n`;
      context += `- **Security:** ${preferences.security || 'Not set'}\n\n`;
    }
    
    if (projectMemories.length > 0) {
      context += `## Recent Project Context\n\n`;
      projectMemories.forEach((memory, index) => {
        context += `### ${index + 1}. ${memory.metadata?.type || 'Memory'} (${memory.metadata?.category || 'general'})\n`;
        context += `${memory.memory.substring(0, 200)}${memory.memory.length > 200 ? '...' : ''}\n\n`;
      });
    }
    
    return context;
    
  } catch (error) {
    console.error('Failed to get session context from mem0:', error);
    return 'Failed to retrieve session context from mem0.';
  } finally {
    await memory.disconnect();
  }
}

// CLI interface
if (require.main === module) {
  const query = process.argv[2] || 'project context';
  const command = process.argv[3] || 'project';
  
  switch (command) {
    case 'preferences':
      recallGlobalPreferences().then(context => {
        console.log(context);
      });
      break;
    case 'session':
      getSessionContext().then(context => {
        console.log(context);
      });
      break;
    default:
      recallProjectContext(query).then(context => {
        console.log(context);
      });
  }
}