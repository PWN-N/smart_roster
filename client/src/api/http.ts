import axios, { AxiosError } from "axios";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  count?: number;
  data: T;
  errors?: unknown;
  conflicts?: unknown[];
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; errors?: unknown; conflicts?: unknown[] }>;
    const message = axiosError.response?.data?.message;
    const details = axiosError.response?.data?.errors;
    const conflicts = axiosError.response?.data?.conflicts;
    const detailText = details && typeof details === "object"
      ? Object.values(details).flat().filter((value): value is string => typeof value === "string").join(" ")
      : "";
    const conflictText = conflicts?.map((item) => typeof item === "object" && item !== null && "message" in item ? String(item.message) : "").filter(Boolean).join(" ");
    return [message, detailText, conflictText].filter(Boolean).join(" — ") || axiosError.message;
  }
  return error instanceof Error ? error.message : "Unexpected error";
}

export async function getData<T>(url: string, params?: Record<string, string | number | boolean | undefined>) {
  const { data } = await http.get<ApiEnvelope<T>>(url, { params });
  return data;
}

export async function postData<T>(url: string, body?: unknown) {
  const { data } = await http.post<ApiEnvelope<T>>(url, body);
  return data;
}

export async function putData<T>(url: string, body?: unknown) {
  const { data } = await http.put<ApiEnvelope<T>>(url, body);
  return data;
}

export async function patchData<T>(url: string, body?: unknown) {
  const { data } = await http.patch<ApiEnvelope<T>>(url, body);
  return data;
}

