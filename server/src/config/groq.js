import Groq from 'groq-sdk';
import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

let clientInstance = null;

export function getGroqClient() {
  if (!env.groqApiKey) {
    throw new AppError(
      'Groq AI is not configured on the server. Set GROQ_API_KEY to enable AI features.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  if (!clientInstance) {
    clientInstance = new Groq({
      apiKey: env.groqApiKey,
      timeout: env.aiTimeoutMs,
    });
  }

  return clientInstance;
}

export async function generateCompletion({
  messages,
  jsonMode = false,
  temperature = 0.2,
  maxTokens = 2048,
}) {
  const client = getGroqClient();

  try {
    const completion = await client.chat.completions.create({
      model: env.groqModel,
      messages,
      temperature,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    });

    const content = completion?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new AppError('AI provider returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
    }

    return content;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (!env.isTest) {
      console.error('[ExpenseFlow][Groq]', err?.status || err?.name, err?.message);
    }
    if (err?.status === 429) {
      throw new AppError(
        'AI provider rate limit exceeded. Please try again shortly.',
        429,
        'AI_RATE_LIMITED'
      );
    }
    if (err?.status === 401 || err?.status === 403) {
      throw new AppError(
        'AI provider authentication failed. Please check GROQ_API_KEY in .env.',
        503,
        'AI_CONFIG_ERROR'
      );
    }
    if (err?.status === 400 || err?.status === 404) {
      throw new AppError(
        `Configured Groq model ("${env.groqModel}") is invalid or unavailable. Update GROQ_MODEL in .env.`,
        502,
        'AI_MODEL_ERROR'
      );
    }
    throw new AppError(
      'AI service is temporarily unavailable. Please try again later.',
      503,
      'AI_UNAVAILABLE'
    );
  }
}

export async function generateStructuredJson({
  messages,
  schema,
  temperature = 0.1,
  maxTokens = 2048,
}) {
  const raw = await generateCompletion({
    messages,
    jsonMode: true,
    temperature,
    maxTokens,
  });

  let parsedJson;
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AppError(
      'AI returned malformed JSON output.',
      502,
      'AI_INVALID_RESPONSE'
    );
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      'AI response failed schema validation.',
      502,
      'AI_INVALID_RESPONSE',
      validated.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
    );
  }

  return validated.data;
}

export default {
  getGroqClient,
  generateCompletion,
  generateStructuredJson,
};
