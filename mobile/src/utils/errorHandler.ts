import axios, { AxiosError } from 'axios';

export interface NormalizedApiError {
  status: number | null;
  code: string;
  message: string;
  isNetworkError: boolean;
  isTimeout: boolean;
  isUnauthorized: boolean;
  isUnverified?: boolean;
}

interface BackendErrorPayload {
  message?: string;
  error?: string;
  isUnverified?: boolean;
  errors?: Array<{ msg?: string; message?: string }>;
}

/**
 * Converts raw Axios/network errors into safe, user-friendly messages
 * without exposing stack traces or internal server details.
 */
export function normalizeApiError(error: unknown): NormalizedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      status: null,
      code: 'UNKNOWN_ERROR',
      message:
        error instanceof Error && error.message
          ? error.message
          : 'An unexpected error occurred. Please try again.',
      isNetworkError: false,
      isTimeout: false,
      isUnauthorized: false,
    };
  }

  const axiosErr = error as AxiosError<BackendErrorPayload>;
  const status = axiosErr.response?.status ?? null;
  const payload = axiosErr.response?.data;

  // Timeout (e.g., Render cold start or slow mobile connection)
  if (axiosErr.code === 'ECONNABORTED' || axiosErr.message?.toLowerCase().includes('timeout')) {
    return {
      status,
      code: 'TIMEOUT',
      message: 'The server is taking longer than expected to respond. Please try again in a moment.',
      isNetworkError: false,
      isTimeout: true,
      isUnauthorized: false,
    };
  }

  // No internet / unreachable server
  if (!axiosErr.response || axiosErr.code === 'ERR_NETWORK') {
    return {
      status: null,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check your internet connection and try again.',
      isNetworkError: true,
      isTimeout: false,
      isUnauthorized: false,
    };
  }

  const backendMessage = payload?.message?.trim();

  switch (status) {
    case 400:
      return {
        status,
        code: 'BAD_REQUEST',
        message: backendMessage || 'Please verify the submitted details and try again.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
      };
    case 401:
      return {
        status,
        code: 'UNAUTHORIZED',
        message: backendMessage || 'Your session has expired. Please sign in again.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: true,
      };
    case 403:
      return {
        status,
        code: 'FORBIDDEN',
        message: backendMessage || 'You do not have permission to perform this action.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
        isUnverified: payload?.isUnverified,
      };
    case 404:
      return {
        status,
        code: 'NOT_FOUND',
        message: backendMessage || 'The requested resource could not be found.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
      };
    case 422: {
      const firstFieldMsg = payload?.errors?.[0]?.msg || payload?.errors?.[0]?.message;
      return {
        status,
        code: 'VALIDATION_ERROR',
        message: backendMessage || firstFieldMsg || 'Please check the form fields for validation errors.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
      };
    }
    case 429:
      return {
        status,
        code: 'RATE_LIMITED',
        message: backendMessage || 'Too many requests. Please wait a moment before trying again.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
      };
    default:
      if (status && status >= 500) {
        return {
          status,
          code: 'SERVER_ERROR',
          message: 'The server encountered an issue processing your request. Please try again later.',
          isNetworkError: false,
          isTimeout: false,
          isUnauthorized: false,
        };
      }
      return {
        status,
        code: 'HTTP_ERROR',
        message: backendMessage || 'Request failed. Please try again.',
        isNetworkError: false,
        isTimeout: false,
        isUnauthorized: false,
      };
  }
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (typeof error === 'string' && error.trim()) return error;
  if (error && typeof error === 'object' && 'isNetworkError' in error) {
    return (error as NormalizedApiError).message || fallback;
  }
  return normalizeApiError(error).message || fallback;
}
