import { isAnswerKey, isMarkingResponse, type AnswerKey, type MarkingResponse, type Question } from './marking/types';

export interface StudentAnswers {
  label: string;
  answers: string[];
}

async function readJson(response: Response, failure: string): Promise<unknown> {
  if (!response.ok) {
    throw new Error(failure);
  }
  const body: unknown = await response.json();
  return body;
}

export async function fetchKeys(): Promise<AnswerKey[]> {
  const body = await readJson(await fetch('/api/keys'), 'Could not load answer keys');
  if (!Array.isArray(body) || !body.every(isAnswerKey)) {
    throw new Error('The keys service sent an unexpected response');
  }
  return body;
}

export async function createKey(title: string, questions: Question[]): Promise<AnswerKey> {
  const response = await fetch('/api/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, questions }),
  });
  const body = await readJson(response, 'Could not save the answer key');
  if (!isAnswerKey(body)) {
    throw new Error('The keys service sent an unexpected response');
  }
  return body;
}

export async function markAnswers(keyId: number, students: StudentAnswers[]): Promise<MarkingResponse> {
  const response = await fetch('/api/markings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyId, students }),
  });
  const body = await readJson(response, 'Marking failed. Check the services are running and try again.');
  if (!isMarkingResponse(body)) {
    throw new Error('The marking service sent an unexpected response');
  }
  return body;
}
