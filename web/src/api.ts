import {
  isAnswerKey,
  isMarkingResponse,
  type AnswerKey,
  type MarkingResponse,
  type Question,
} from './marking/types';

export interface StudentAnswers {
  label: string;
  answers: string[];
}

const RETRY_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAY_MS = 2000;
const MAX_ATTEMPTS = 10;

export interface RetryOptions {
  /** Called before each retry, so the UI can say the service is starting. */
  onRetry?: () => void;
  delayMs?: number;
}

/**
 * The hosted services sleep when idle and return 503 while they start.
 * Retry those responses, and network failures, for about 20 seconds.
 */
export async function fetchWithRetry(
  input: string,
  init: RequestInit = {},
  { onRetry, delayMs = RETRY_DELAY_MS }: RetryOptions = {}
): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    const isLastAttempt = attempt === MAX_ATTEMPTS;
    try {
      const response = await fetch(input, init);
      if (!RETRY_STATUSES.has(response.status) || isLastAttempt) {
        return response;
      }
    } catch (error) {
      if (isLastAttempt) {
        throw error;
      }
    }
    onRetry?.();
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}

async function readJson(response: Response, failure: string): Promise<unknown> {
  if (!response.ok) {
    throw new Error(failure);
  }
  const body: unknown = await response.json();
  return body;
}

export async function fetchKeys(options?: RetryOptions): Promise<AnswerKey[]> {
  const body = await readJson(
    await fetchWithRetry('/api/keys', {}, options),
    'Could not load answer keys'
  );
  if (!Array.isArray(body) || !body.every(isAnswerKey)) {
    throw new Error('The keys service sent an unexpected response');
  }
  return body;
}

export async function createKey(
  title: string,
  questions: Question[],
  options?: RetryOptions
): Promise<AnswerKey> {
  const response = await fetchWithRetry(
    '/api/keys',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, questions }),
    },
    options
  );
  const body = await readJson(response, 'Could not save the answer key');
  if (!isAnswerKey(body)) {
    throw new Error('The keys service sent an unexpected response');
  }
  return body;
}

export async function markAnswers(
  keyId: number,
  students: StudentAnswers[],
  options?: RetryOptions
): Promise<MarkingResponse> {
  const response = await fetchWithRetry(
    '/api/markings',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyId, students }),
    },
    options
  );
  const body = await readJson(
    response,
    'Marking failed. Check the services are running and try again.'
  );
  if (!isMarkingResponse(body)) {
    throw new Error('The marking service sent an unexpected response');
  }
  return body;
}
