import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, APP_CONFIG } from '../config/env';
import { secureStorage, isJwtExpired } from '../utils/secureStorage';
import { normalizeApiError } from '../utils/errorHandler';

type UnauthorizedHandler = () => void;

let onUnauthorizedCallback: UnauthorizedHandler | null = null;
let isHandlingUnauthorized = false;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorizedCallback = handler;
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
  skipAuth?: boolean;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: APP_CONFIG.API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config: RetryableConfig) => {
    config.headers = config.headers || {};

    if (!config.skipAuth) {
      const token = await secureStorage.getToken();
      if (token) {
        if (isJwtExpired(token)) {
          await secureStorage.clearAuthSession();
          if (onUnauthorizedCallback && !isHandlingUnauthorized) {
            isHandlingUnauthorized = true;
            try {
              onUnauthorizedCallback();
            } finally {
              setTimeout(() => {
                isHandlingUnauthorized = false;
              }, 1000);
            }
          }
          return Promise.reject(
            new axios.AxiosError('Session expired. Please sign in again.', 'ERR_TOKEN_EXPIRED')
          );
        }
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    const isFormData =
      typeof FormData !== 'undefined' && config.data instanceof FormData;
    if (config.data && !isFormData && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    if (config.method?.toLowerCase() === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now(),
      };
    }

    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const config = error?.config as RetryableConfig | undefined;

    // Retry idempotent GET requests once on transient gateway/cold-start errors
    if (
      config &&
      !config._retried &&
      config.method?.toLowerCase() === 'get' &&
      (!error.response || [502, 503, 504].includes(error.response.status))
    ) {
      config._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 1200));
      return apiClient.request(config);
    }

    const normalized = normalizeApiError(error);

    if (normalized.isUnauthorized && !config?.skipAuth) {
      await secureStorage.clearAuthSession();
      if (onUnauthorizedCallback && !isHandlingUnauthorized) {
        isHandlingUnauthorized = true;
        try {
          onUnauthorizedCallback();
        } finally {
          setTimeout(() => {
            isHandlingUnauthorized = false;
          }, 1000);
        }
      }
    }

    return Promise.reject(normalized);
  }
);

export async function apiGet<T>(url: string, config?: AxiosRequestConfig & { skipAuth?: boolean }): Promise<T> {
  return apiClient.get(url, config) as Promise<T>;
}

export async function apiPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig & { skipAuth?: boolean }
): Promise<T> {
  return apiClient.post(url, data, config) as Promise<T>;
}

export async function apiPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig & { skipAuth?: boolean }
): Promise<T> {
  return apiClient.put(url, data, config) as Promise<T>;
}

export async function apiPatch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig & { skipAuth?: boolean }
): Promise<T> {
  return apiClient.patch(url, data, config) as Promise<T>;
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig & { skipAuth?: boolean }): Promise<T> {
  return apiClient.delete(url, config) as Promise<T>;
}

export default apiClient;
