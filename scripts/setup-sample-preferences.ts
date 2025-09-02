import Mem0Client from '../src/memory/mem0-client';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Setup script to load sample global instructions and preferences
 * This gives users a starting point for their Claude Code memory system
 */
async function setupSamplePreferences() {
  console.log('🔧 Setting up sample Claude Code preferences...');

  const memory = new Mem0Client();
  
  try {
    await memory.initialize();

    // Load sample instructions from JSON file
    const sampleFile = path.join(__dirname, '../examples/sample-global-instructions.json');
    
    if (!fs.existsSync(sampleFile)) {
      console.log('❌ Sample instructions file not found');
      return;
    }

    const sampleData = JSON.parse(fs.readFileSync(sampleFile, 'utf8'));

    // Store global preferences
    console.log('📝 Storing global preferences...');
    await memory.saveContext('claude-code-preferences', {
      ...sampleData.preferences,
      timestamp: new Date().toISOString(),
      source: 'sample-setup'
    });

    // Store operating guidelines as project-independent memories
    console.log('📝 Storing operating guidelines...');
    for (const [guideline, description] of Object.entries(sampleData.operatingGuidelines)) {
      await memory.add(
        `${guideline}: ${description}`,
        'claude-code-global',
        {
          type: 'preference',
          category: 'operating-guidelines',
          sensitivity: 'public',
          timestamp: new Date().toISOString()
        }
      );
    }

    // Store workflow patterns
    console.log('📝 Storing workflow patterns...');
    for (const [pattern, command] of Object.entries(sampleData.workflowPatterns)) {
      await memory.add(
        `${pattern}: ${command}`,
        'claude-code-global',
        {
          type: 'architecture',
          category: 'workflow-patterns',
          sensitivity: 'public',
          timestamp: new Date().toISOString()
        }
      );
    }

    // Store example commands as reference
    console.log('📝 Storing example commands...');
    await memory.saveContext('example-commands', sampleData.exampleCommands);

    console.log('');
    console.log('✅ Sample preferences setup complete!');
    console.log('');
    console.log('📋 What was configured:');
    console.log('• Global preferences (communication style, code preferences, etc.)');
    console.log('• Operating guidelines (data classification, context rules, etc.)');  
    console.log('• Workflow patterns (session startup, decision storage, etc.)');
    console.log('• Example commands for reference');
    console.log('');
    console.log('🔍 To view your preferences:');
    console.log('npx ts-node scripts/recall-project-context.ts preferences');
    console.log('');
    console.log('✏️  To customize your preferences:');
    console.log('npx ts-node scripts/claude-memory-helpers.ts store-preferences \'{"key": "value"}\'');
    console.log('');
    console.log('📚 Full command reference in: examples/sample-global-instructions.json');

  } catch (error) {
    console.error('❌ Failed to setup sample preferences:', error);
  } finally {
    await memory.disconnect();
  }
}

// CLI interface
if (require.main === module) {
  setupSamplePreferences();
}

export { setupSamplePreferences };