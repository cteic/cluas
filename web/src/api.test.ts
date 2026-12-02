/**
 * @jest-environment node
 */
import { fetchWithRetry } from './api';

function respond(status: number): Response {
  return new Response('{}', { status });
}

describe('fetchWithRetry', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retries while a sleeping service returns 503, then returns the first real response', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(respond(503))
      .mockResolvedValueOnce(respond(503))
      .mockResolvedValueOnce(respond(200));
    const onRetry = jest.fn();

    const response = await fetchWithRetry('/api/keys', {}, { onRetry, delayMs: 0 });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it('does not retry a client error', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(respond(422));

    const response = await fetchWithRetry('/api/markings', {}, { delayMs: 0 });

    expect(response.status).toBe(422);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries a network failure and gives up after ten attempts', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(fetchWithRetry('/api/keys', {}, { delayMs: 0 })).rejects.toThrow(
      'Failed to fetch'
    );
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
});
