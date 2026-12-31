import axios from "axios";

/**
 * Axios instance prepared for future Express.js backend integration.
 * Set NEXT_PUBLIC_API_URL in .env.local (e.g. http://localhost:5000/api)
 * When the backend is ready, swap the mock services to use this client.
 */
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Request interceptor: attach auth token when real auth is implemented.
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("lesstaxi_auth");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { token?: string };
        if (parsed.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
        }
      } catch {
        // ignore malformed storage
      }
    }
  }
  return config;
});

// Response interceptor: normalize errors for the UI.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "An unexpected error occurred.";
    return Promise.reject(new Error(message));
  }
);
