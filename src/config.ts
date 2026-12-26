import { config as loadEnv } from 'dotenv';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

loadEnv();

export interface AppConfig {
  port: number;
  recipesDir: string;
  llmBaseUrl: string;
  llmModel: string;
  llmApiKey: string;
  llmTimeoutMs: number;
  fetchTimeoutMs: number;
  maxPageChars: number;
}

function env(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.trim() !== '' ? v.trim() : fallback;
}

export const config: AppConfig = {
  port: parseInt(env('PORT', '3000'), 10),
  recipesDir: resolve(process.cwd(), env('RECIPES_DIR', 'recipes')),
  llmBaseUrl: env('LLM_BASE_URL', 'http://localhost:1234/v1').replace(/\/+$/, ''),
  llmModel: env('LLM_MODEL', 'qwen/qwen4-35b-a3b'),
  llmApiKey: env('LLM_API_KEY', 'lmstudio'),
  llmTimeoutMs: parseInt(env('LLM_TIMEOUT_MS', '120000'), 10),
  fetchTimeoutMs: parseInt(env('FETCH_TIMEOUT_MS', '15000'), 10),
  maxPageChars: parseInt(env('MAX_PAGE_CHARS', '60000'), 10),
};

export function ensureRecipesDir(): void {
  mkdirSync(config.recipesDir, { recursive: true });
}
