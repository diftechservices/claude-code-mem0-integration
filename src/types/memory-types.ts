/**
 * Core types for Claude Code Mem0 Integration
 */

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

export interface ProjectContext {
  globalPreferences: any;
  projectMemories: MemorySearchResult[];
  projectNamespace: string;
}

export interface ClaudeCodePreferences {
  toolSelection: string;
  codeStyle: string;
  communicationStyle: string;
  advisoryRole: string;
  security: string;
  decisionMaking: string;
  codeReview: string;
  slackPermissions?: string;
  notifications?: string;
  timestamp: string;
}

export type MemoryType = 'conversation' | 'decision' | 'preference' | 'architecture';
export type MemoryCategory = string; // flexible categories like 'mem0', 'odoo', 'slack', 'auth', etc.
export type SensitivityLevel = 'public' | 'personal' | 'internal' | 'confidential';