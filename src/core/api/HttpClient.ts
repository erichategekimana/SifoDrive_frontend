import { ApiEndpoints } from './ApiEndpoints';
import type { ApiResponse, ApiErrorResponse, TokenPair } from './ApiTypes';
import { AppError, AuthError, ConsentRequiredError, HttpError, NetworkError, ValidationError } from '../errors/AppError';
import { LocalStorageService } from '../storage/LocalStorageService';
import { Logger } from '../utils/Logger';

const logger = new Logger('HttpClient');

export class HttpClient {
  private static instance: HttpClient;
  private readonly storage: LocalStorageService;
  private isRefreshing = false;
  private refreshSubscribers: Array<{
    resolve: (token: string) => void;
    reject: (err: unknown) => void;
  }> = [];

  private constructor() {
    this.storage = LocalStorageService.getInstance();
  }

  public static getInstance(): HttpClient {
    if (!HttpClient.instance) {
      HttpClient.instance = new HttpClient();
    }
    return HttpClient.instance;
  }

  /**
   * Primary request method with error handling and automatic retry on 401.
   */
  public async request<T = unknown>(
    url: string,
    options: RequestInit = {},
    requiresAuth = true,
    isRetry = false
  ): Promise<T> {
    const headers = new Headers(options.headers || {});
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    if (requiresAuth) {
      const tokens = this.storage.getItem<TokenPair>('sifo_tokens');
      if (tokens?.access) {
        headers.set('Authorization', `Bearer ${tokens.access}`);
      }
    }

    // Only attach candidate / exam session headers on Sifo exam API routes (never leak to unrelated endpoints)
    const isExamApiRoute = url.includes('/exams/') || url.includes('/examinations/');
    if (isExamApiRoute) {
      try {
        const candidateToken =
          sessionStorage.getItem('sifo_candidate_access_token') ||
          localStorage.getItem('sifo_candidate_access_token');
        if (candidateToken && !headers.has('X-Candidate-Token')) {
          headers.set('X-Candidate-Token', candidateToken);
        }
      } catch {}

      try {
        const examToken =
          sessionStorage.getItem('sifo_active_exam_token') ||
          sessionStorage.getItem('sifo_exam_session_token');
        if (examToken && !headers.has('X-Exam-Token')) {
          headers.set('X-Exam-Token', examToken);
        }
      } catch {}
    }

    const controller = new AbortController();
    const externalSignal = options.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }
    const timeoutId = setTimeout(() => controller.abort(), 30_000);

    try {
      logger.debug(`[${options.method || 'GET'}] ${url}`);
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      // Handle 204 No Content
      if (response.status === 204) {
        return null as unknown as T;
      }

      // Handle 401 Unauthorized with Automatic Refresh
      if (response.status === 401 && requiresAuth && !isRetry) {
        logger.warn(`Received 401 for ${url.split('?')[0]}, attempting token refresh`);
        try {
          const newAccessToken = await this.handleTokenRefresh();
          // Retry the original request with the new token
          const retryHeaders = new Headers(options.headers || {});
          retryHeaders.set('Authorization', `Bearer ${newAccessToken}`);
          return this.request<T>(url, { ...options, headers: retryHeaders }, requiresAuth, true);
        } catch (refreshErr) {
          logger.error('Token refresh failed:', refreshErr);
          const tokens = this.storage.getItem<TokenPair>('sifo_tokens');
          if (tokens?.refresh) {
            this.storage.removeItem('sifo_tokens');
            this.storage.removeItem('sifo_user');
            window.dispatchEvent(new CustomEvent('sifo:auth-expired'));
            throw new AuthError('Session expired. Please log in again.');
          }
          throw new AuthError('Authentication required.', 'authentication_failed', 401);
        }
      }

      let json: unknown;
      try {
        json = await response.json();
      } catch {
        // Response wasn't JSON
        if (!response.ok) {
          throw new HttpError(response.statusText || 'Server Error', response.status);
        }
        return null as unknown as T;
      }

      // Handle HTTP errors or envelope success: false
      if (!response.ok) {
        this.handleErrorResponse(response.status, json);
      }

      // If response matches standard envelope { success: true, data: ... }
      if (json && typeof json === 'object' && 'success' in json) {
        const env = json as ApiResponse<T>;
        if (env.success === false) {
          this.handleErrorResponse(response.status, json);
        }
        // Return data if present, otherwise whole envelope
        return (env.data !== undefined ? env.data : env) as T;
      }

      return json as T;
    } catch (err: unknown) {
      if (err instanceof AppError) {
        throw err;
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new NetworkError('Request timed out or was cancelled.');
      }
      if (err instanceof TypeError && err.message.includes('fetch')) {
        throw new NetworkError();
      }
      logger.error('Unhandled request exception:', err);
      throw new AppError(err instanceof Error ? err.message : 'Unknown network failure');
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  /**
   * Concurrency-safe token refresh mutex queue.
   */
  private async handleTokenRefresh(): Promise<string> {
    const tokens = this.storage.getItem<TokenPair>('sifo_tokens');
    if (!tokens?.refresh) {
      throw new AuthError('No refresh token available');
    }

    if (this.isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        this.refreshSubscribers.push({ resolve, reject });
      });
    }

    this.isRefreshing = true;
    const originalRefresh = tokens.refresh;

    const performRefresh = async (): Promise<string> => {
      // Re-read storage inside lock in case another tab already rotated the token
      const latestTokens = this.storage.getItem<TokenPair>('sifo_tokens');
      if (!latestTokens?.refresh) {
        throw new AuthError('Session logged out during token refresh');
      }
      if (latestTokens.refresh !== originalRefresh && latestTokens.access) {
        return latestTokens.access;
      }

      logger.info('Refreshing access token...');
      const refreshController = new AbortController();
      const refreshTimer = setTimeout(() => refreshController.abort(), 15_000);
      try {
        const response = await fetch(ApiEndpoints.AUTH.TOKEN_REFRESH, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh: latestTokens.refresh }),
          signal: refreshController.signal,
        });

        if (!response.ok) {
          throw new AuthError('Failed to refresh token', 'token_refresh_failed', response.status);
        }

        const json = await response.json();
        const newAccess = json.access || (json.data && json.data.access);
        if (!newAccess) {
          throw new AuthError('Malformed token refresh response');
        }

        // Guard against logout-vs-refresh race: never revive a session if user logged out in-flight
        const currentAfterFetch = this.storage.getItem<TokenPair>('sifo_tokens');
        if (!currentAfterFetch?.refresh) {
          throw new AuthError('Session cleared during refresh');
        }

        this.storage.setItem('sifo_tokens', {
          access: newAccess,
          refresh: json.refresh || latestTokens.refresh,
        });

        logger.info('Access token refreshed successfully');
        return newAccess;
      } finally {
        clearTimeout(refreshTimer);
      }
    };

    try {
      const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: { request: <R>(name: string, cb: () => Promise<R>) => Promise<R> } }).locks : undefined;
      const newAccess = locks
        ? await locks.request('sifo_jwt_refresh', performRefresh)
        : await performRefresh();

      // Notify waiting requests
      const subscribers = this.refreshSubscribers;
      this.refreshSubscribers = [];
      subscribers.forEach((sub) => sub.resolve(newAccess));

      return newAccess;
    } catch (err) {
      const subscribers = this.refreshSubscribers;
      this.refreshSubscribers = [];
      subscribers.forEach((sub) => sub.reject(err));
      throw err;
    } finally {
      this.isRefreshing = false;
    }
  }

  /**
   * Maps server error JSON to typed AppError subclass.
   */
  private handleErrorResponse(status: number, json: unknown): never {
    const errEnv = json as ApiErrorResponse & { message?: string; detail?: string };
    const errorBlock = errEnv?.error;
    let fallbackMessage: string | undefined = errEnv?.message || errEnv?.detail;
    if (!fallbackMessage && json && typeof json === 'object' && !Array.isArray(json)) {
      const firstFieldErr = Object.values(json as Record<string, unknown>).find(
        (v) => typeof v === 'string' || (Array.isArray(v) && typeof v[0] === 'string')
      );
      if (typeof firstFieldErr === 'string') fallbackMessage = firstFieldErr;
      else if (Array.isArray(firstFieldErr) && typeof firstFieldErr[0] === 'string') fallbackMessage = firstFieldErr[0];
    }
    const message = errorBlock?.message || fallbackMessage || 'A server error occurred.';
    const code = errorBlock?.code || 'server_error';
    const details = errorBlock?.details;

    if (code === 'consent_required') {
      throw new ConsentRequiredError(message);
    }
    if (status === 401 || code === 'authentication_failed' || code === 'token_expired') {
      throw new AuthError(message, code, status);
    }
    if (status === 400 && (details || code === 'validation_error')) {
      throw new ValidationError(message, details);
    }

    throw new HttpError(message, status, code, details);
  }

  // Convenience HTTP Methods
  public get<T>(url: string, requiresAuth = true): Promise<T> {
    return this.request<T>(url, { method: 'GET' }, requiresAuth);
  }

  public post<T>(url: string, data?: unknown, requiresAuth = true): Promise<T> {
    return this.request<T>(
      url,
      {
        method: 'POST',
        body: data !== undefined ? (data instanceof FormData ? data : JSON.stringify(data)) : undefined,
      },
      requiresAuth
    );
  }

  public patch<T>(url: string, data?: unknown, requiresAuth = true): Promise<T> {
    return this.request<T>(
      url,
      {
        method: 'PATCH',
        body: data !== undefined ? (data instanceof FormData ? data : JSON.stringify(data)) : undefined,
      },
      requiresAuth
    );
  }

  public delete<T>(url: string, requiresAuth = true): Promise<T> {
    return this.request<T>(url, { method: 'DELETE' }, requiresAuth);
  }
}
