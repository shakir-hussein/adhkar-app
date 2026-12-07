import type { Auth, Counts, Entry, Person } from './model';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

type PersonDto = { id: string; name: string; isDeleted: boolean; updatedAt: string };
type EntryDto = { id: string; personId: string; date: string; counts: Counts; isDeleted: boolean; updatedAt: string; createdAt?: string };
export type SyncResult = { cursor: number; persons: PersonDto[]; entries: EntryDto[]; serverTime: string };

async function call<T>(base: string, path: string, body: unknown, token?: string): Promise<T> {
  const url = base.replace(/\/+$/, '') + path;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم، تأكد من الإنترنت وعنوان الخادم', 0);
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (data && (data.message || (data.errors && Object.values(data.errors).flat()[0]))) as string | undefined;
    throw new ApiError(msg || (res.status === 401 ? 'انتهت الجلسة، سجّل الدخول مجددًا' : `خطأ من الخادم (${res.status})`), res.status);
  }
  return data as T;
}

export const api = {
  login: (base: string, email: string, password: string) =>
    call<Auth>(base, '/api/auth/login', { email, password }),
  register: (base: string, name: string, email: string, password: string) =>
    call<Auth>(base, '/api/auth/register', { name, email, password }),
  forgotPassword: (base: string, email: string) =>
    call<{ message: string }>(base, '/api/auth/forgot-password', { email }),
  resetPassword: (base: string, email: string, code: string, newPassword: string) =>
    call<Auth>(base, '/api/auth/reset-password', { email, code, newPassword }),
  changePassword: (base: string, token: string, currentPassword: string, newPassword: string) =>
    call<Auth>(base, '/api/auth/change-password', { currentPassword, newPassword }, token),
  sync: (base: string, token: string, cursor: number, persons: Person[], entries: Entry[]) =>
    call<SyncResult>(base, '/api/sync', {
      cursor,
      persons: persons.map(({ id, name, isDeleted, updatedAt }) => ({ id, name, isDeleted, updatedAt })),
      entries: entries.map(({ id, personId, date, counts, isDeleted, updatedAt, createdAt }) =>
        ({ id, personId, date, counts, isDeleted, updatedAt, createdAt })),
    }, token),
};
