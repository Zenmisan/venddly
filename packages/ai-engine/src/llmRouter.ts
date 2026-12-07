import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';

export interface LLMToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface LLMMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LLMToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface LLMResponse {
  content: string;
  toolCalls?: LLMToolCall[];
  provider: 'groq' | 'gemini' | 'claude';
}

/**
 * Direct multi-provider LLM router (no proxy / no Agent Router, zero hardcoded keys).
 * Priority: Groq (primary, sub-second) -> Gemini -> Direct Claude.
 */
export class LLMRouter {
  private static getGroq(): Groq | null {
    const apiKey = process.env['GROQ_API_KEY'];
    return apiKey ? new Groq({ apiKey }) : null;
  }

  private static getGemini(): GoogleGenerativeAI | null {
    const apiKey = process.env['GEMINI_API_KEY'];
    return apiKey ? new GoogleGenerativeAI(apiKey) : null;
  }

  private static getClaude(): Anthropic | null {
    const apiKey = process.env['ANTHROPIC_API_KEY'];
    return apiKey ? new Anthropic({ apiKey }) : null;
  }

  static async generate(params: {
    systemPrompt: string;
    messages: LLMMessage[];
    tools?: LLMToolDefinition[];
    timeoutMs?: number;
  }): Promise<LLMResponse | null> {
    const timeoutMs = params.timeoutMs ?? 12_000;
    const providers: Array<{ name: string; run: () => Promise<LLMResponse> }> = [];

    const groq = this.getGroq();
    if (groq) {
      providers.push({
        name: 'groq',
        run: () => this.callGroq(groq, params.systemPrompt, params.messages, params.tools),
      });
    }

    const gemini = this.getGemini();
    if (gemini) {
      providers.push({
        name: 'gemini',
        run: () => this.callGemini(gemini, params.systemPrompt, params.messages, params.tools),
      });
    }

    const claude = this.getClaude();
    if (claude) {
      providers.push({
        name: 'claude',
        run: () => this.callClaude(claude, params.systemPrompt, params.messages, params.tools),
      });
    }

    for (const provider of providers) {
      try {
        const timeout = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`${provider.name} timeout after ${timeoutMs}ms`)), timeoutMs),
        );
        return await Promise.race([provider.run(), timeout]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[LLMRouter] ${provider.name} failed: ${msg}`);
      }
    }

    // Returning null signals the caller to hand off cleanly rather than invent fake catalog data.
    return null;
  }

  private static async callGroq(
    client: Groq,
    systemPrompt: string,
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
  ): Promise<LLMResponse> {
    const groqMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const groqTools =
      tools && tools.length > 0
        ? tools.map((t) => ({
            type: 'function' as const,
            function: { name: t.name, description: t.description, parameters: t.inputSchema },
          }))
        : undefined;

    try {
      const response = await client.chat.completions.create({
        model: process.env['GROQ_MODEL'] || 'openai/gpt-oss-120b',
        messages: groqMessages,
        max_tokens: 1024,
        ...(groqTools ? { tools: groqTools, tool_choice: 'auto', parallel_tool_calls: false } : {}),
      });

      const msg = response.choices[0]?.message;
      const toolCalls: LLMToolCall[] =
        msg?.tool_calls?.map((tc) => ({
          id: tc.id,
          name: tc.function.name,
          input: JSON.parse(tc.function.arguments || '{}') as Record<string, unknown>,
        })) ?? [];

      return {
        content: msg?.content || '',
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        provider: 'groq',
      };
    } catch {
      const fallback = await client.chat.completions.create({
        model: process.env['GROQ_FALLBACK_MODEL'] || 'openai/gpt-oss-20b',
        messages: groqMessages,
        max_tokens: 768,
      });
      return {
        content: fallback.choices[0]?.message?.content || '',
        provider: 'groq',
      };
    }
  }

  private static async callGemini(
    client: GoogleGenerativeAI,
    systemPrompt: string,
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
  ): Promise<LLMResponse> {
    const model = client.getGenerativeModel({
      model: process.env['GEMINI_MODEL'] || 'gemini-2.5-flash',
      systemInstruction: systemPrompt,
      ...(tools && tools.length > 0
        ? {
            tools: [
              {
                functionDeclarations: tools.map((t) => ({
                  name: t.name,
                  description: t.description,
                  parameters: t.inputSchema as never,
                })),
              },
            ],
          }
        : {}),
    });

    const contents = messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));

    const result = await model.generateContent({ contents });
    const parts = result.response.candidates?.[0]?.content?.parts ?? [];
    const textParts: string[] = [];
    const toolCalls: LLMToolCall[] = [];

    for (const p of parts) {
      if (p.text) textParts.push(p.text);
      if (p.functionCall) {
        toolCalls.push({
          id: `gemini_${Date.now()}`,
          name: p.functionCall.name,
          input: (p.functionCall.args ?? {}) as Record<string, unknown>,
        });
      }
    }

    return {
      content: textParts.join('\n').trim(),
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      provider: 'gemini',
    };
  }

  private static async callClaude(
    client: Anthropic,
    systemPrompt: string,
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
  ): Promise<LLMResponse> {
    const response = await client.messages.create({
      model: process.env['ANTHROPIC_MODEL'] || 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      ...(tools && tools.length > 0
        ? {
            tools: tools.map((t) => ({
              name: t.name,
              description: t.description,
              input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
            })),
          }
        : {}),
    });

    const toolCalls: LLMToolCall[] = [];
    const textParts: string[] = [];

    for (const block of response.content) {
      if (block.type === 'text') textParts.push(block.text);
      if (block.type === 'tool_use') {
        toolCalls.push({
          id: block.id,
          name: block.name,
          input: (block.input ?? {}) as Record<string, unknown>,
        });
      }
    }

    return {
      content: textParts.join('\n').trim(),
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      provider: 'claude',
    };
  }
}
