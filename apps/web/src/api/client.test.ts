import { describe, expect, test } from 'bun:test';
import { ApiError, createApiClient, type FetchLike } from './client';

function recordingFetch(response: Response) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    return response.clone();
  };
  return { calls, fetchImpl };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('createApiClient', () => {
  test('prefixes /api/v1, sends cookies and the active store header', async () => {
    const { calls, fetchImpl } = recordingFetch(json({ ok: true }));
    const api = createApiClient({ fetchImpl, getStoreId: () => 'store-1' });

    await api.get('/me');

    expect(calls[0]!.url).toBe('/api/v1/me');
    expect(calls[0]!.init.credentials).toBe('include');
    expect(new Headers(calls[0]!.init.headers).get('X-Store-Id')).toBe('store-1');
  });

  test('omits X-Store-Id when no store is active', async () => {
    const { calls, fetchImpl } = recordingFetch(json({ ok: true }));
    const api = createApiClient({ fetchImpl, getStoreId: () => null });

    await api.get('/me');

    expect(new Headers(calls[0]!.init.headers).has('X-Store-Id')).toBe(false);
  });

  test('serialises JSON bodies and drops undefined query params', async () => {
    const { calls, fetchImpl } = recordingFetch(json({ ok: true }));
    const api = createApiClient({ fetchImpl });

    await api.post('/stores/s1/products', { name: 'Ankara Set' }, { query: { q: 'ank', cursor: undefined } });

    expect(calls[0]!.url).toBe('/api/v1/stores/s1/products?q=ank');
    expect(calls[0]!.init.method).toBe('POST');
    expect(calls[0]!.init.body).toBe(JSON.stringify({ name: 'Ankara Set' }));
    expect(new Headers(calls[0]!.init.headers).get('Content-Type')).toBe('application/json');
  });

  test('turns the contract error shape into an ApiError', async () => {
    const { fetchImpl } = recordingFetch(
      json(
        {
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Your bank name did not match. Check the account number and try again.',
            fieldErrors: { accountNumber: ['Nigerian bank account number must be 10 digits'] },
          },
        },
        422,
      ),
    );
    const api = createApiClient({ fetchImpl });

    const error = await api.get('/x').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(422);
    expect(apiError.code).toBe('VALIDATION_FAILED');
    expect(apiError.fieldErrors.accountNumber).toEqual(['Nigerian bank account number must be 10 digits']);
  });

  test('gives a plain-language error when the server sends no error body', async () => {
    const { fetchImpl } = recordingFetch(new Response('Bad gateway', { status: 502 }));
    const api = createApiClient({ fetchImpl });

    const error = (await api.get('/x').catch((e: unknown) => e)) as ApiError;

    expect(error.code).toBe('HTTP_502');
    expect(error.message).not.toContain('502');
  });

  test('reports network failures as an offline ApiError', async () => {
    const api = createApiClient({
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });

    const error = (await api.get('/x').catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe('NETWORK_OFFLINE');
    expect(error.status).toBe(0);
  });
});
