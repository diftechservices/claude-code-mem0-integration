import { MemoryClient } from 'mem0ai';
import { QdrantClient } from '@qdrant/js-client-rest';
import Redis from 'ioredis';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface MemorySearchResult {
  id: string;
  memory: string;
  score?: number;
  metadata?: any;
}

export interface MemoryAddResult {
  id: string;
  memory: string;
  event: string;
}

export interface Mem0Config {
  apiKey: string;
  useCloud: boolean;
  qdrant: {
    host: string;
    port: number;
    apiKey?: string;
    collection: string;
  };
  redis: {
    host: string;
    port: number;
  };
}

export class Mem0Client {
  private mem0Client?: MemoryClient;
  private qdrant?: QdrantClient;
  private redis?: Redis;
  private initialized: boolean = false;
  private config: Mem0Config;
  private useCloudMode: boolean;

  constructor(customConfig?: Partial<Mem0Config>) {
    // Load configuration from environment or custom config
    this.config = {
      apiKey: process.env.MEM0_API_KEY || '',
      useCloud: process.env.MEM0_USE_CLOUD === 'true',
      qdrant: {
        host: process.env.QDRANT_HOST || 'localhost',
        port: parseInt(process.env.QDRANT_PORT || '6333'),
        apiKey: process.env.QDRANT_API_KEY || '',
        collection: process.env.QDRANT_COLLECTION || 'claude_code_memory',
      },
      redis: {
        host: process.env.REDIS_MEM0_HOST || 'localhost',
        port: parseInt(process.env.REDIS_MEM0_PORT || '6380'),
      },
      ...customConfig
    };

    // Determine if we should use cloud mode (has API key) or local mode
    this.useCloudMode = !!(this.config.apiKey && this.config.apiKey.trim() !== '');
    
    if (this.useCloudMode) {
      console.log('Initializing Mem0 in cloud mode');
      try {
        this.mem0Client = new MemoryClient({ apiKey: this.config.apiKey });
      } catch (error) {
        console.error('Failed to initialize Mem0 cloud client:', error);
        this.useCloudMode = false;
        this.initializeLocalMode();
      }
    } else {
      console.log('Initializing Mem0 in local mode (fallback)');
      this.initializeLocalMode();
    }
  }

  private initializeLocalMode(): void {
    // Initialize Qdrant client for local vector storage
    this.qdrant = new QdrantClient({
      url: `http://${this.config.qdrant.host}:${this.config.qdrant.port}`,
      apiKey: this.config.qdrant.apiKey || undefined,
    });

    // Initialize Redis client for caching
    this.redis = new Redis({
      host: this.config.redis.host,
      port: this.config.redis.port,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
    });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      if (this.useCloudMode) {
        // Cloud mode initialization (mem0Client already created)
        console.log('✅ Mem0 cloud client ready');
      } else {
        // Local mode initialization
        await this.initializeLocalStorage();
      }
      
      this.initialized = true;
      console.log(`✅ Mem0 client initialized (mode: ${this.useCloudMode ? 'cloud' : 'local'})`);
    } catch (error) {
      console.error('❌ Failed to initialize Mem0 client:', error);
      throw error;
    }
  }

  private async initializeLocalStorage(): Promise<void> {
    if (!this.qdrant || !this.redis) {
      throw new Error('Local storage clients not initialized');
    }

    // Test Qdrant connection and create collection if needed
    try {
      const collections = await this.qdrant.getCollections();
      const collectionExists = collections.collections.some(
        col => col.name === this.config.qdrant.collection
      );

      if (!collectionExists) {
        await this.qdrant.createCollection(this.config.qdrant.collection, {
          vectors: {
            size: 1536, // Standard embedding size
            distance: 'Cosine',
          },
        });
      }

      console.log(`✅ Qdrant connected. Collections: ${collections.collections.length}`);
    } catch (error) {
      throw new Error(`Qdrant connection failed: ${error}`);
    }

    // Test Redis connection
    try {
      await this.redis!.ping();
      console.log('✅ Redis connected');
    } catch (error) {
      throw new Error(`Redis connection failed: ${error}`);
    }
  }

  async add(
    messages: string | { role: string; content: string }[],
    userId?: string,
    metadata?: any
  ): Promise<MemoryAddResult[]> {
    await this.initialize();

    const memoryData = {
      messages: typeof messages === 'string' ? messages : messages,
      user_id: userId || 'default',
      metadata: metadata || {},
    };

    if (this.useCloudMode && this.mem0Client) {
      try {
        console.log('Adding memory via Mem0 cloud API');
        const result = await this.mem0Client.add(memoryData.messages, { user_id: memoryData.user_id, metadata: memoryData.metadata });
        console.log(`✅ Memory added via cloud (${result.length} entries)`);
        // Convert Mem0 cloud API result to our interface format
        return result.map(item => ({
          id: item.id || 'unknown',
          memory: item.memory || '',
          event: item.event || 'add'
        }));
      } catch (error) {
        console.error('Mem0Client.add (cloud) error:', error);
        throw new Error('Failed to add memory via cloud API');
      }
    } else {
      // Local storage fallback
      try {
        console.log('Adding memory via local storage');
        const id = `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const memoryText = typeof messages === 'string' ? messages : JSON.stringify(messages);
        
        // Store in Redis for quick access
        const cacheKey = `memory:${memoryData.user_id}:${id}`;
        await this.redis!.setex(cacheKey, 86400 * 30, JSON.stringify({
          id,
          memory: memoryText,
          metadata: memoryData.metadata,
          timestamp: new Date().toISOString()
        }));

        console.log('✅ Memory added via local storage');
        return [{
          id,
          memory: memoryText,
          event: 'add'
        }];
      } catch (error) {
        console.error('Mem0Client.add (local) error:', error);
        throw new Error('Failed to add memory via local storage');
      }
    }
  }

  async search(query: string, userId?: string, limit: number = 10): Promise<MemorySearchResult[]> {
    await this.initialize();

    if (this.useCloudMode && this.mem0Client) {
      try {
        console.log('Searching memories via Mem0 cloud API');
        const results = await this.mem0Client.search(query, { user_id: userId || 'default', limit });
        console.log(`✅ Found ${results.length} memories via cloud`);
        return results.map(item => ({
          id: item.id || 'unknown',
          memory: item.memory || '',
          score: item.score || 0,
          metadata: item.metadata || {}
        }));
      } catch (error) {
        console.error('Mem0Client.search (cloud) error:', error);
        return [];
      }
    } else {
      // Local storage fallback - simple Redis key search
      try {
        console.log('Getting all memories via local storage');
        const pattern = `memory:${userId || 'default'}:*`;
        const keys = await this.redis!.keys(pattern);
        
        const memories: MemorySearchResult[] = [];
        for (const key of keys.slice(0, limit)) {
          const data = await this.redis!.get(key);
          if (data) {
            const parsed = JSON.parse(data);
            memories.push({
              id: parsed.id,
              memory: parsed.memory,
              score: 1.0, // Default score for local storage
              metadata: parsed.metadata || {}
            });
          }
        }

        console.log(`✅ Retrieved ${memories.length} memories via local storage`);
        return memories;
      } catch (error) {
        console.error('Mem0Client.search (local) error:', error);
        return [];
      }
    }
  }

  // Context storage methods
  async saveContext(key: string, context: any): Promise<void> {
    await this.initialize();
    const cacheKey = `context:${key}`;
    await this.redis!.set(cacheKey, JSON.stringify(context));
    console.log(`💾 Saved context: ${key}`);
  }

  async getContext(key: string): Promise<any | null> {
    await this.initialize();
    const cacheKey = `context:${key}`;
    const data = await this.redis!.get(cacheKey);
    if (data) {
      console.log(`📖 Retrieved context: ${key}`);
      return JSON.parse(data);
    }
    return null;
  }

  // Analysis caching methods
  async cacheAnalysis(url: string, analysis: any, ttl: number = 86400): Promise<void> {
    await this.initialize();
    const cacheKey = `analysis:${url}`;
    await this.redis!.setex(cacheKey, ttl, JSON.stringify({
      analysis,
      timestamp: new Date().toISOString()
    }));
    console.log(`💾 Cached analysis for ${url} (TTL: ${ttl}s)`);
  }

  async getCachedAnalysis(url: string): Promise<any | null> {
    await this.initialize();
    const cacheKey = `analysis:${url}`;
    const data = await this.redis!.get(cacheKey);
    if (data) {
      console.log(`✅ Cache hit for ${url}`);
      const parsed = JSON.parse(data);
      return parsed.analysis;
    }
    return null;
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; mode: string; details: any }> {
    const details: any = {
      useCloudMode: this.useCloudMode,
      initialized: this.initialized
    };

    try {
      if (this.useCloudMode) {
        details.mode = 'cloud';
        details.mem0Client = !!this.mem0Client;
      } else {
        details.mode = 'local';
        if (this.redis) {
          await this.redis.ping();
          details.redis = 'connected';
        }
        if (this.qdrant) {
          await this.qdrant.getCollections();
          details.qdrant = 'connected';
        }
      }

      return {
        status: 'healthy',
        mode: details.mode,
        details
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        mode: this.useCloudMode ? 'cloud' : 'local',
        details: {
          ...details,
          error: error instanceof Error ? error.message : String(error)
        }
      };
    }
  }

  async disconnect(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
    console.log(`🔌 Disconnected from memory stores (mode: ${this.useCloudMode ? 'cloud' : 'local'})`);
  }
}

export default Mem0Client;