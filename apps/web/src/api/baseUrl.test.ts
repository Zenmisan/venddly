import { expect, test } from 'bun:test';
import { API_BASE, apiUrl } from './baseUrl';

test('no VITE_API_BASE_URL keeps API paths relative', () => {
  expect(API_BASE).toBe('');
  expect(apiUrl('/api/v1/me')).toBe('/api/v1/me');
});
