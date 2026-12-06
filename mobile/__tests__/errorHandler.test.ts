import { AxiosError, AxiosHeaders } from 'axios';
import { getErrorMessage, normalizeApiError } from '../src/utils/errorHandler';

function makeAxiosError(status: number | null, data?: any, code?: string): AxiosError {
  const headers = new AxiosHeaders();
  const config = { headers } as any;
  const response = status
    ? ({ status, data, statusText: '', headers, config } as any)
    : undefined;
  return new AxiosError(code || 'Error', code, config, undefined, response);
}

describe('API Error Handling', () => {
  test('handles offline / no network errors cleanly', () => {
    const err = makeAxiosError(null, undefined, 'ERR_NETWORK');
    const normalized = normalizeApiError(err);
    expect(normalized.isNetworkError).toBe(true);
    expect(normalized.message).toContain('internet connection');
  });

  test('handles timeout / cold start errors cleanly', () => {
    const err = makeAxiosError(null, undefined, 'ECONNABORTED');
    const normalized = normalizeApiError(err);
    expect(normalized.isTimeout).toBe(true);
    expect(normalized.message).toContain('taking longer than expected');
  });

  test('handles 401 unauthorized and marks session expired', () => {
    const err = makeAxiosError(401, { message: 'Token expired' });
    const normalized = normalizeApiError(err);
    expect(normalized.isUnauthorized).toBe(true);
    expect(normalized.status).toBe(401);
  });

  test('handles 403 forbidden and unverified accounts', () => {
    const err = makeAxiosError(403, {
      message: 'Please verify OTP first',
      isUnverified: true,
    });
    const normalized = normalizeApiError(err);
    expect(normalized.status).toBe(403);
    expect(normalized.isUnverified).toBe(true);
  });

  test('handles 422 validation errors and 500 without leaking stack traces', () => {
    const vErr = makeAxiosError(422, {
      errors: [{ msg: 'Meeting date cannot be in the past' }],
    });
    expect(normalizeApiError(vErr).message).toContain('past');

    const sErr = makeAxiosError(500, { stack: 'TypeError at /app/server.js:12' });
    const sNorm = normalizeApiError(sErr);
    expect(sNorm.message).not.toContain('server.js');
    expect(getErrorMessage(sNorm)).toContain('server encountered an issue');
  });
});
