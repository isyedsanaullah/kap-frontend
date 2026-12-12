// src/api/api.js
import axios from "axios";
import { API_URL } from "../config";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

/* ── In-memory access token ─────────────────────────────────── */
let accessToken = null;
export const setAccessToken   = (t) => { accessToken = t; };
export const clearAccessToken = () => { accessToken = null; };

/* ── Logout callback (set by AuthContext) ───────────────────── */
let _logoutFn = null;
export const registerLogoutHandler = (fn) => { _logoutFn = fn; };

/* ── Auth header on every request ──────────────────────────── */
api.interceptors.request.use((config) => {
  const token = accessToken || localStorage.getItem("kap_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ── Response interceptor ───────────────────────────────────── */
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const code   = err.response?.data?.code;
    const url    = err.config?.url || "";

    /* ── Suspended shop → show notice and preserve offline IndexedDB ── */
    if (status === 403 && code === "SHOP_SUSPENDED") {
      window.dispatchEvent(new CustomEvent("kap-shop-suspended", {
        detail: {
          statusReason:
            err.response?.data?.statusReason ||
            err.response?.data?.message ||
            "This shop account is currently suspended."
        }
      }));
      return Promise.reject(err);
    }

    /* ── Database errors → dispatch popup event, NEVER logout ── */
    if (code === "DATABASE_UNAVAILABLE" || code === "DATABASE_TIMEOUT") {
      window.dispatchEvent(new CustomEvent("kap-db-error", {
        detail: {
          code,
          message: err.response?.data?.message || "Database connection failed."
        }
      }));
      return Promise.reject(err);
    }

    /* ── 401 on protected requests → clear auth state ────────── */
    // Do NOT logout for /auth/login or /auth/logout 401s
    // Do NOT logout for database errors (handled above)
    if (status === 401 && !url.includes("/auth/login") && !url.includes("/auth/logout")) {
      const msg =
        code === "SESSION_REVOKED"
          ? "Your session was logged out from another device."
          : undefined;
      _logoutFn?.(msg, { skipApi: true });
    }

    /* ── Offline mutation counter ────────────────────────────── */
    const method     = err.config?.method?.toUpperCase();
    const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
    const isOffline  = !err.response;

    if (isMutation && isOffline) {
      const n = Number(localStorage.getItem("kap-pending") || 0);
      localStorage.setItem("kap-pending", String(n + 1));
      window.dispatchEvent(new CustomEvent("kap-pending-change"));
    }

    return Promise.reject(err);
  }
);

export default api;