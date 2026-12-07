import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, ApiError, SyncResult } from './api';
import { Auth, Counts, Entry, Person, uuid } from './model';
import { DEFAULT_API_URL } from './config';

const KEY = 'adhkar.state.v1';

export interface State {
  persons: Record<string, Person>;
  entries: Record<string, Entry>;
  cursor: number;
  auth?: Auth;
  apiUrl: string;
  selectedPersonId?: string;
  lastSyncAt?: string;
}

export type SyncStatus = 'local' | 'idle' | 'syncing' | 'ok' | 'error' | 'expired';

type Action =
  | { type: 'LOAD'; state: State }
  | { type: 'PUT_PERSON'; person: Person }
  | { type: 'PUT_ENTRY'; entry: Entry }
  | { type: 'SELECT'; id?: string }
  | { type: 'SET_URL'; url: string }
  | { type: 'LOGIN'; auth: Auth }
  | { type: 'LOGOUT' }
  | { type: 'EXPIRED' }
  | { type: 'SYNCED'; pushed: { persons: Record<string, string>; entries: Record<string, string> }; res: SyncResult };

const initial: State = { persons: {}, entries: {}, cursor: 0, apiUrl: DEFAULT_API_URL };
const t = (iso: string) => Date.parse(iso) || 0;

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'LOAD': return a.state;
    case 'PUT_PERSON': return { ...s, persons: { ...s.persons, [a.person.id]: a.person } };
    case 'PUT_ENTRY': return { ...s, entries: { ...s.entries, [a.entry.id]: a.entry } };
    case 'SELECT': return { ...s, selectedPersonId: a.id };
    case 'SET_URL': return { ...s, apiUrl: a.url };
    case 'LOGIN': {
      // نفس الحساب (إعادة دخول أو تغيير كلمة المرور): نكمل من نفس المؤشر ولا يضيع شيء
      if (s.auth && s.auth.userId === a.auth.userId) return { ...s, auth: { ...a.auth, expired: false } };
      // حساب مختلف عن السابق: نبدأ صفحة جديدة حتى لا تختلط البيانات
      if (s.auth) return { ...initial, apiUrl: s.apiUrl, auth: a.auth };
      // أول دخول: المؤشر من الصفر، وكل ما سُجِّل قبل الدخول يبقى "dirty" فيُرفع للحساب
      return { ...s, auth: a.auth, cursor: 0 };
    }
    case 'EXPIRED': return s.auth ? { ...s, auth: { ...s.auth, expired: true } } : s;
    // عند الخروج: نمسح البيانات من الجهاز حتى لا تختلط بحساب آخر
    case 'LOGOUT': return { ...initial, apiUrl: s.apiUrl };
    case 'SYNCED': {
      const persons = { ...s.persons };
      const entries = { ...s.entries };
      // ما رُفع ولم يتغيّر بعدها: لم يعد بحاجة لرفع
      for (const [id, at] of Object.entries(a.pushed.persons))
        if (persons[id]?.updatedAt === at) persons[id] = { ...persons[id], dirty: false };
      for (const [id, at] of Object.entries(a.pushed.entries))
        if (entries[id]?.updatedAt === at) entries[id] = { ...entries[id], dirty: false };
      // ما وصل من الأجهزة الأخرى: "آخر تعديل يفوز"
      for (const p of a.res.persons) {
        const cur = persons[p.id];
        if (cur?.dirty && t(cur.updatedAt) > t(p.updatedAt)) continue;
        persons[p.id] = { ...p, dirty: false };
      }
      for (const e of a.res.entries) {
        const cur = entries[e.id];
        if (cur?.dirty && t(cur.updatedAt) > t(e.updatedAt)) continue;
        entries[e.id] = { ...e, createdAt: e.createdAt || e.updatedAt, counts: clean(e.counts), dirty: false };
      }
      return { ...s, persons, entries, cursor: a.res.cursor, lastSyncAt: new Date().toISOString() };
    }
  }
}

function clean(c: Counts): Counts {
  const out: Counts = {};
  for (const [k, v] of Object.entries(c || {})) if (v) out[k as keyof Counts] = v;
  return out;
}

interface Ctx {
  ready: boolean;
  state: State;
  persons: Person[];
  status: SyncStatus;
  syncError?: string;
  pending: number;
  addPerson(name: string): Person;
  removePerson(id: string, deleted?: boolean): void;
  select(id?: string): void;
  addEntry(personId: string, date: string, counts: Counts): Entry;
  setEntryDeleted(id: string, deleted: boolean): void;
  setApiUrl(url: string): void;
  login(auth: Auth): void;
  logout(): void;
  syncNow(): Promise<void>;
}

const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string>();
  const ref = useRef(state);
  ref.current = state;
  const syncing = useRef(false);
  const again = useRef(false);

  // ---------- التحميل والحفظ المحلي ----------
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => { if (raw) dispatch({ type: 'LOAD', state: { ...initial, ...JSON.parse(raw) } }); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const h = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}); }, 300);
    return () => clearTimeout(h);
  }, [state, ready]);

  // ---------- المزامنة ----------
  const syncNow = useCallback(async () => {
    const s = ref.current;
    if (!s.auth) { setStatus('local'); return; }
    if (s.auth.expired) { setStatus('expired'); return; }
    if (syncing.current) { again.current = true; return; }
    syncing.current = true;
    setStatus('syncing');
    try {
      for (let round = 0; round < 20; round++) {
        const cur = ref.current;
        if (!cur.auth || cur.auth.expired) break;
        const persons = Object.values(cur.persons).filter((p) => p.dirty).slice(0, 500);
        const entries = Object.values(cur.entries).filter((e) => e.dirty).slice(0, 2000);
        const res = await api.sync(cur.apiUrl, cur.auth.token, cur.cursor, persons, entries);
        const pushed = {
          persons: Object.fromEntries(persons.map((p) => [p.id, p.updatedAt])),
          entries: Object.fromEntries(entries.map((e) => [e.id, e.updatedAt])),
        };
        dispatch({ type: 'SYNCED', pushed, res });
        ref.current = reducer(ref.current, { type: 'SYNCED', pushed, res });
        const left = Object.values(ref.current.persons).some((p) => p.dirty) || Object.values(ref.current.entries).some((e) => e.dirty);
        if (!left && !again.current) break;
        again.current = false;
      }
      setStatus('ok');
      setSyncError(undefined);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        // لا نحذف شيئًا: نطلب إعادة الدخول فقط، والتغييرات المحلية تُرفع بعدها
        dispatch({ type: 'EXPIRED' });
        ref.current = reducer(ref.current, { type: 'EXPIRED' });
        setSyncError('انتهت الجلسة (ربما تغيّرت كلمة المرور). سجّل الدخول من جديد');
        setStatus('expired');
      } else {
        setSyncError(err.message);
        setStatus('error');
      }
    } finally {
      syncing.current = false;
    }
  }, []);

  // بعد أي تغيير محلي: مزامنة بعد ثانية ونصف
  const pending = useMemo(
    () => Object.values(state.persons).filter((p) => p.dirty).length + Object.values(state.entries).filter((e) => e.dirty).length,
    [state.persons, state.entries]);

  useEffect(() => {
    if (!ready || !state.auth || state.auth.expired || pending === 0) return;
    const h = setTimeout(syncNow, 1500);
    return () => clearTimeout(h);
  }, [pending, ready, state.auth, syncNow]); // eslint-disable-line react-hooks/exhaustive-deps

  // عند فتح التطبيق، وكل دقيقة، وعند الرجوع إليه
  useEffect(() => {
    if (!ready) return;
    setStatus(!ref.current.auth ? 'local' : ref.current.auth.expired ? 'expired' : 'idle');
    syncNow();
    const iv = setInterval(syncNow, 60_000);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') syncNow(); });
    return () => { clearInterval(iv); sub.remove(); };
  }, [ready, state.auth?.token, syncNow]);

  // ---------- العمليات ----------
  const now = () => new Date().toISOString();

  const value: Ctx = {
    ready,
    state,
    status,
    syncError,
    pending,
    persons: useMemo(() => Object.values(state.persons).filter((p) => !p.isDeleted).sort((a, b) => a.name.localeCompare(b.name, 'ar')), [state.persons]),
    addPerson(name) {
      const p: Person = { id: uuid(), name: name.trim().slice(0, 60), isDeleted: false, updatedAt: now(), dirty: true };
      dispatch({ type: 'PUT_PERSON', person: p });
      dispatch({ type: 'SELECT', id: p.id });
      return p;
    },
    removePerson(id, deleted = true) {
      const p = ref.current.persons[id];
      if (p) dispatch({ type: 'PUT_PERSON', person: { ...p, isDeleted: deleted, updatedAt: now(), dirty: true } });
    },
    select: (id) => dispatch({ type: 'SELECT', id }),
    addEntry(personId, date, counts) {
      const at = now();
      const e: Entry = { id: uuid(), personId, date, counts: clean(counts), isDeleted: false, createdAt: at, updatedAt: at, dirty: true };
      dispatch({ type: 'PUT_ENTRY', entry: e });
      return e;
    },
    setEntryDeleted(id, deleted) {
      const e = ref.current.entries[id];
      if (e) dispatch({ type: 'PUT_ENTRY', entry: { ...e, isDeleted: deleted, updatedAt: now(), dirty: true } });
    },
    setApiUrl: (url) => dispatch({ type: 'SET_URL', url: url.trim() }),
    login: (auth) => { dispatch({ type: 'LOGIN', auth }); setSyncError(undefined); },
    logout: () => { dispatch({ type: 'LOGOUT' }); setStatus('local'); },
    syncNow,
  };

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
