/* eslint-disable linebreak-style */
import axios from 'axios';
import { routes } from '@/router/routes';
import { rememberPostLoginPath } from '@/lib/http/postLoginRedirect';
import { BASE_URL, API_AUTH } from '@/lib/http/endpoints';
import { useAuthStore } from '@/store/useAuthentications';
import { useApiLoadingStore } from '@/store/useApiLoading';

type Navigate = (path: string) => void;

// The router registers itself at startup; the client must not import it (it would close an import cycle with every feature page).
let navigate: Navigate = (path) => {
  window.location.assign(path);
};

export const setNavigate = (handler: Navigate) => {
  navigate = handler;
};

const apiClient = axios.create({
  baseURL: BASE_URL,
});

let isRefreshing = false;
let refreshSubscribers: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const subscribeTokenRefresh = (
  resolve: (token: string) => void,
  reject: (error: unknown) => void
) => {
  refreshSubscribers.push({ resolve, reject });
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach(({ resolve }) => resolve(token));
  refreshSubscribers = [];
};

const onRefreshError = (error: unknown) => {
  refreshSubscribers.forEach(({ reject }) => reject(error));
  refreshSubscribers = [];
};

apiClient.interceptors.request.use(
  (config) => {
    useApiLoadingStore.getState().startRequest();

    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    useApiLoadingStore.getState().finishRequest();
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    useApiLoadingStore.getState().finishRequest();
    return response;
  },
  async (error) => {
    useApiLoadingStore.getState().finishRequest();

    const { config, response } = error;
    const originalRequest = config;

    const isAuthEndpoint =
      originalRequest?.url?.includes('/v1/auth/login') ||
      originalRequest?.url?.includes('/v1/auth/refresh-tokens') ||
      originalRequest?.url?.includes('/v1/auth/register') ||
      originalRequest?.url?.includes('/v1/auth/oauth');

    if (response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(
            (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(apiClient(originalRequest));
            },
            (refreshErr: unknown) => {
              reject(refreshErr);
            }
          );
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        isRefreshing = false;
        useAuthStore.getState().clearTokens();
        rememberPostLoginPath();
        navigate(routes.login);
        return Promise.reject(error);
      }

      try {
        const refreshEndpoint = API_AUTH.POST_REFRESH_TOKEN.startsWith('http')
          ? API_AUTH.POST_REFRESH_TOKEN
          : `${BASE_URL}${API_AUTH.POST_REFRESH_TOKEN}`;

        const refreshResponse = await axios.post(refreshEndpoint, {
          refreshToken,
        });

        const resBody = refreshResponse.data;
        const payload = resBody?.data || resBody?.tokens || resBody;

        const accessToken = payload?.access?.token;
        const newRefreshToken = payload?.refresh?.token || refreshToken;

        if (!accessToken) {
          throw new Error('Refresh token response missing access token');
        }

        // Update Zustand store (this also updates localStorage)
        useAuthStore.getState().setTokens(accessToken, newRefreshToken);

        isRefreshing = false;
        onRefreshed(accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return await apiClient(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        onRefreshError(refreshError);
        useAuthStore.getState().clearTokens();
        rememberPostLoginPath();
        navigate(routes.login);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
