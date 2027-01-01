import axios from "axios";

export const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

export const DOCTOR_TOKEN_KEY = "doctorToken_v1";

export const API = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

export function getDoctorToken() {
  try {
    return localStorage.getItem(DOCTOR_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setDoctorToken(token) {
  try {
    localStorage.setItem(DOCTOR_TOKEN_KEY, token);
    window.dispatchEvent(
      new StorageEvent("storage", { key: DOCTOR_TOKEN_KEY, newValue: token })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearDoctorToken() {
  try {
    localStorage.removeItem(DOCTOR_TOKEN_KEY);
    window.dispatchEvent(
      new StorageEvent("storage", { key: DOCTOR_TOKEN_KEY, newValue: null })
    );
  } catch {
    // ignore storage errors
  }
}

/**
 * Decodes JWT payload (without verifying signature) to read doctorId/exp on the client.
 */
export function parseJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getDoctorIdFromToken(token = getDoctorToken()) {
  const payload = parseJwtPayload(token);
  if (!payload) return null;
  if (payload.exp && Date.now() >= payload.exp * 1000) {
    return null;
  }
  return payload.id || null;
}

export function getDoctorAuthHeaders(extra = {}) {
  const token = getDoctorToken();
  return token ? { Authorization: `Bearer ${token}`, ...extra } : { ...extra };
}
