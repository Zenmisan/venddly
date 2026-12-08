import { describe, expect, test } from 'bun:test';
import { ApiError, createApiClient } from '../api/client';
import { appStatus, classifyApiError } from './appStatus';

describe('classifyApiError', () => {
  test('401 means the session expired', () => {
    expect(classifyApiError(new ApiError(401, 'UNAUTHORIZED', 'x'))).toBe('signed-out');
  });
  test('503 means maintenance', () => {
    expect(classifyApiError(new ApiError(503, 'MAINTENANCE', 'x'))).toBe('maintenance');
  });
  test('other errors stay on the screen that made the call', () => {
    expect(classifyApiError(new ApiError(404, 'NOT_FOUND', 'x'))).toBeNull();
    expect(classifyApiError(new ApiError(0, 'NETWORK_OFFLINE', 'x'))).toBeNull();
    expect(classifyApiError(new ApiError(500, 'HTTP_500', 'x'))).toBeNull();
  });
});

test('the client reports errors and appStatus keeps the first serious one', async () => {
  appStatus.reset();
  const client = createApiClient({
    fetchImpl: async () => new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'no' } }), { status: 401 }),
    onError: appStatus.report,
  });
  await expect(client.get('/stores/x/home')).rejects.toBeInstanceOf(ApiError);
  expect(appStatus.get()).toBe('signed-out');
  appStatus.report(new ApiError(503, 'MAINTENANCE', 'x'));
  expect(appStatus.get()).toBe('signed-out');
  appStatus.reset();
  expect(appStatus.get()).toBe('ok');
});
