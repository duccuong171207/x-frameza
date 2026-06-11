/** Thin fetch wrapper with JSON handling and error surfacing. */
export async function apiFetch<T = any>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = (data && (data.error || data.message)) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  get: <T = any>(url: string) => apiFetch<T>(url),
  post: <T = any>(url: string, body?: any) =>
    apiFetch<T>(url, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body ?? {}) }),
  patch: <T = any>(url: string, body?: any) =>
    apiFetch<T>(url, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  put: <T = any>(url: string, body?: any) =>
    apiFetch<T>(url, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T = any>(url: string) => apiFetch<T>(url, { method: 'DELETE' }),
};
