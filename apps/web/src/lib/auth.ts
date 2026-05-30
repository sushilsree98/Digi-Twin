'use client';

export function setAuthToken(token: string) {
  localStorage.setItem('dt_token', token);
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('dt_token');
}

export function clearAuthToken() {
  localStorage.removeItem('dt_token');
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
}
