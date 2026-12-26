import { config } from '../config.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  jsonSchema?: Record<string, unknown>;
}

/**
 * Minimal OpenAI-compatible chat completions client.
 * Works with LM Studio (localhost:1234), OpenAI, Anthropic-compatible proxies, etc.
 */
export async function chat(messages: ChatMessage[], options: LlmOptions = {}): Promise<string> {
  const url = `${config.llmBaseUrl}/chat/completions`;

  const body: Record<string, unknown> = {
    model: config.llmModel,
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens,
  };

  // Add JSON mode if requested
  if (options.jsonMode) {
    if (options.jsonSchema) {
      // LM Studio style: full JSON schema nested under .schema
      body.response_format = {
        type: 'json_schema',
        json_schema: {
          schema: options.jsonSchema,
        },
      };
    } else {
      // OpenAI style: json_object (works with most OpenAI-compatible servers)
      body.response_format = { type: 'json_object' };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.llmTimeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llmApiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`LLM request failed (${res.status}): ${text}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('LLM returned no content');
    }
    return content;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * List available models from the LLM server (for diagnostics).
 */
export async function listModels(): Promise<string[]> {
  const url = `${config.llmBaseUrl}/models`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${config.llmApiKey}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: Array<{ id: string }> };
    return data.data?.map((m) => m.id) ?? [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
