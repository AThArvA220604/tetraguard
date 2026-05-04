import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";
import { env } from "@/lib/env";
import { ApiError } from "./errors";

/**
 * Single source of truth for HTTP. Components NEVER import axios directly —
 * they call services that wrap this client.
 */
export const api: AxiosInstance = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL ?? "/api",
  timeout: 20_000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

/* ------- Request: attach auth + correlation ID for audit traceability ------- */
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Lazy import to avoid client/server boundary issues
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("tg_access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers["X-Request-Id"] =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
  return config;
});

/* --------- Response: silent token refresh + normalized ApiError -------- */
let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<{ message?: string; code?: string; details?: unknown }>) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status ?? 0;

    if (status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        refreshing ??= refreshAccessToken();
        const token = await refreshing;
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("tg_access_token");
          window.location.href = "/login";
        }
      } finally {
        refreshing = null;
      }
    }

    throw new ApiError({
      status,
      code: error.response?.data?.code ?? (status === 0 ? "NETWORK" : "UNKNOWN"),
      message:
        error.response?.data?.message ??
        error.message ??
        "Something went wrong",
      details: error.response?.data?.details as Record<string, unknown> | undefined,
    });
  }
);

async function refreshAccessToken(): Promise<string> {
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL ?? "/api"}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) throw new Error("refresh_failed");
  const data = (await res.json()) as { accessToken: string };
  if (typeof window !== "undefined") {
    window.localStorage.setItem("tg_access_token", data.accessToken);
  }
  return data.accessToken;
}
