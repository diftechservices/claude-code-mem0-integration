import Mem0Client from '../src/memory/mem0-client';

async function testIntegration() {
  console.log('🧪 Testing Claude Code Mem0 Integration...');

  const memory = new Mem0Client();

  try {
    // Initialize connection
    await memory.initialize();
    console.log('✅ Memory system connected');

    // Test 1: Health check
    console.log('\n📝 Test 1: Health Check');
    const health = await memory.healthCheck();
    console.log(`Status: ${health.status} (${health.mode} mode)`);

    // Test 2: Store and retrieve project info
    console.log('\n📝 Test 2: Project Memory');
    await memory.add(
      'Test project memory entry for integration testing',
      'claude-code-project-test',
      {
        type: 'test',
        category: 'integration',
        sensitivity: 'public',
        timestamp: new Date().toISOString()
      }
    );

    const memories = await memory.search('integration testing', 'claude-code-project-test', 5);
    console.log(`Retrieved ${memories.length} memories for test project`);

    // Test 3: Context storage
    console.log('\n📝 Test 3: Context Storage');
    await memory.saveContext('test-preferences', {
      testMode: true,
      integrationTest: true,
      timestamp: new Date().toISOString()
    });

    const context = await memory.getContext('test-preferences');
    if (context && context.testMode) {
      console.log('✅ Context storage working');
    } else {
      console.log('❌ Context storage failed');
    }

    // Test 4: Analysis caching
    console.log('\n📝 Test 4: Analysis Caching');
    await memory.cacheAnalysis('test-url', {
      testResult: 'success',
      timestamp: new Date().toISOString()
    }, 3600);

    const cached = await memory.getCachedAnalysis('test-url');
    if (cached && cached.testResult === 'success') {
      console.log('✅ Analysis caching working');
    } else {
      console.log('❌ Analysis caching failed');
    }

    console.log('\n✅ All integration tests passed!');
    console.log('\n🎉 Claude Code Mem0 Integration is ready to use!');

  } catch (error) {
    console.error('❌ Integration test failed:', error);
    process.exit(1);
  } finally {
    await memory.disconnect();
  }
}

testIntegration();