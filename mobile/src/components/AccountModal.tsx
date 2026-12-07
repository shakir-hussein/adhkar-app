import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../api';
import { useStore } from '../store';
import { C, F, row, textLeft, textRight } from '../theme';
import { GeoPattern, GoldBar } from './Ornaments';

type Mode = 'login' | 'register' | 'forgot' | 'reset';

const TITLES: Record<Mode, string> = {
  login: 'المزامنة بين أجهزتك',
  register: 'إنشاء حساب جديد',
  forgot: 'نسيت كلمة المرور',
  reset: 'تعيين كلمة مرور جديدة',
};

export function AccountModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const store = useStore();
  const { state } = store;
  const loggedIn = !!state.auth && !state.auth.expired;

  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [url, setUrl] = useState(state.apiUrl);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [changeOpen, setChangeOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);

  // عند الفتح: نعبّئ البريد إذا انتهت الجلسة، ونمسح الرسائل القديمة
  useEffect(() => {
    if (!visible) return;
    setErr(undefined); setInfo(undefined); setConfirmOut(false);
    setUrl(state.apiUrl);
    if (state.auth?.expired) { setEmail(state.auth.email); setMode('login'); }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (m: Mode) => { setMode(m); setErr(undefined); setInfo(undefined); };

  const run = async (fn: () => Promise<void>) => {
    setErr(undefined); setInfo(undefined); setBusy(true);
    try { await fn(); } catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };

  const base = () => {
    const b = url.trim();
    if (!/^https?:\/\//i.test(b)) throw new ApiError('عنوان الخادم يجب أن يبدأ بـ http:// أو https://', 0);
    store.setApiUrl(b);
    return b;
  };

  const checkNew = () => {
    if (newPass.length < 6) throw new ApiError('كلمة المرور الجديدة 6 أحرف على الأقل', 0);
    if (newPass !== newPass2) throw new ApiError('كلمتا المرور غير متطابقتين', 0);
  };

  const submit = () => run(async () => {
    const b = base();
    if (mode === 'login') {
      store.login(await api.login(b, email, password));
      setPassword(''); onClose();
    } else if (mode === 'register') {
      store.login(await api.register(b, name, email, password));
      setPassword(''); onClose();
    } else if (mode === 'forgot') {
      if (!email.trim()) throw new ApiError('اكتب بريدك الإلكتروني', 0);
      const r = await api.forgotPassword(b, email);
      setCode(''); setNewPass(''); setNewPass2('');
      setMode('reset');
      setInfo(r.message);
    } else {
      if (code.replace(/\D/g, '').length < 6 && code.replace(/[^٠-٩\d]/g, '').length < 6)
        throw new ApiError('اكتب الرمز المكوّن من 6 أرقام', 0);
      checkNew();
      store.login(await api.resetPassword(b, email, code, newPass));
      setNewPass(''); setNewPass2(''); setCode('');
      setMode('login');
      onClose();
    }
  });

  const changePassword = () => run(async () => {
    if (!state.auth) return;
    checkNew();
    const auth = await api.changePassword(state.apiUrl, state.auth.token, password, newPass);
    store.login(auth);
    setPassword(''); setNewPass(''); setNewPass2('');
    setChangeOpen(false);
    setInfo('تم تغيير كلمة المرور ✓ — تم تسجيل خروج الأجهزة الأخرى، سجّل الدخول فيها بكلمة المرور الجديدة');
  });

  const last = state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleString('ar-SA') : 'لم تتم بعد';
  const submitLabel = mode === 'login' ? 'دخول' : mode === 'register' ? 'إنشاء الحساب' : mode === 'forgot' ? 'إرسال الرمز إلى بريدي' : 'حفظ كلمة المرور الجديدة';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.top}>
            <GeoPattern id="acc" opacity={0.18} />
            <Text style={s.title}>{loggedIn ? 'حسابي والمزامنة' : TITLES[mode]}</Text>
            <Text style={s.sub}>
              {loggedIn || mode === 'login' || mode === 'register'
                ? 'سجّل بنفس الحساب على الجوال والكمبيوتر لتظهر أذكارك في الجهازين'
                : mode === 'forgot' ? 'سنرسل رمزًا من 6 أرقام إلى بريدك الإلكتروني' : 'اكتب الرمز الذي وصلك وكلمة المرور الجديدة'}
            </Text>
          </View>
          <GoldBar />
          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }} keyboardShouldPersistTaps="handled">
            {info && <Text style={[s.info, textRight]}>{info}</Text>}

            {loggedIn && state.auth ? (
              <>
                <Info label="الاسم" value={state.auth.name} />
                <Info label="البريد" value={state.auth.email} />
                <Info label="آخر مزامنة" value={last} />
                <Info label="تغييرات بانتظار الرفع" value={String(store.pending)} />
                {store.syncError && <Text style={[s.err, textRight]}>{store.syncError}</Text>}
                <Btn label={store.status === 'syncing' ? 'جاري المزامنة…' : 'مزامنة الآن'} onPress={store.syncNow} />

                {/* تغيير كلمة المرور */}
                <Btn label={changeOpen ? 'إلغاء تغيير كلمة المرور' : 'تغيير كلمة المرور'} onPress={() => { setChangeOpen(!changeOpen); setErr(undefined); }} ghost />
                {changeOpen && (
                  <View style={s.panel}>
                    <Field label="كلمة المرور الحالية" value={password} onChange={setPassword} secure />
                    <Field label="كلمة المرور الجديدة" value={newPass} onChange={setNewPass} secure />
                    <Field label="تأكيد كلمة المرور الجديدة" value={newPass2} onChange={setNewPass2} secure />
                    {err && <Text style={[s.err, textRight]}>{err}</Text>}
                    <Btn label="حفظ كلمة المرور" onPress={changePassword} busy={busy} />
                  </View>
                )}

                <Btn
                  label={confirmOut ? (store.pending ? `تأكيد الخروج (ستضيع ${store.pending} تغييرات لم تُرفع)` : 'تأكيد تسجيل الخروج') : 'تسجيل الخروج'}
                  onPress={() => { if (!confirmOut) { setConfirmOut(true); return; } store.logout(); setConfirmOut(false); onClose(); }}
                  ghost danger />
              </>
            ) : (
              <>
                {state.auth?.expired && (
                  <Text style={[s.warn, textRight]}>انتهت الجلسة على هذا الجهاز (ربما تغيّرت كلمة المرور). سجّل الدخول من جديد — بياناتك المحفوظة هنا لن تضيع.</Text>
                )}

                {(mode === 'login' || mode === 'register') && (
                  <View style={[s.tabs, { flexDirection: row }]}>
                    {(['login', 'register'] as const).map((m) => (
                      <Pressable key={m} onPress={() => go(m)} style={[s.tab, mode === m && s.tabOn]}>
                        <Text style={[s.tabT, mode === m && { color: '#fff' }]}>{m === 'login' ? 'تسجيل الدخول' : 'حساب جديد'}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {mode === 'register' && <Field label="الاسم" value={name} onChange={setName} />}
                <Field label="البريد الإلكتروني" value={email} onChange={setEmail} keyboard="email-address" ltr editable={mode !== 'reset'} />

                {(mode === 'login' || mode === 'register') && <Field label="كلمة المرور" value={password} onChange={setPassword} secure />}

                {mode === 'reset' && (
                  <>
                    <Field label="الرمز (6 أرقام)" value={code} onChange={setCode} keyboard="number-pad" ltr big />
                    <Field label="كلمة المرور الجديدة" value={newPass} onChange={setNewPass} secure />
                    <Field label="تأكيد كلمة المرور الجديدة" value={newPass2} onChange={setNewPass2} secure />
                  </>
                )}

                {(mode === 'login' || mode === 'register') && (
                  <Field label="عنوان الخادم (API)" value={url} onChange={setUrl} keyboard="url" ltr />
                )}

                {err && <Text style={[s.err, textRight]}>{err}</Text>}
                <Btn label={submitLabel} onPress={submit} busy={busy} />

                {mode === 'login' && (
                  <Pressable onPress={() => go('forgot')} style={s.link}><Text style={s.linkT}>نسيت كلمة المرور؟</Text></Pressable>
                )}
                {mode === 'reset' && (
                  <Pressable onPress={() => go('forgot')} style={s.link}><Text style={s.linkT}>لم يصلك الرمز؟ أعد الإرسال</Text></Pressable>
                )}
                {(mode === 'forgot' || mode === 'reset') && (
                  <Pressable onPress={() => go('login')} style={s.link}><Text style={s.linkT}>الرجوع لتسجيل الدخول</Text></Pressable>
                )}
                {mode !== 'forgot' && mode !== 'reset' && !state.auth && (
                  <Text style={[s.note, textRight]}>بدون حساب يعمل البرنامج ويحفظ على هذا الجهاز فقط، وعند تسجيل الدخول تُرفع قراءاتك تلقائيًا.</Text>
                )}
              </>
            )}
            <Btn label="إغلاق" onPress={onClose} ghost />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={[s.infoRow, { flexDirection: row }]}>
      <Text style={s.infoL}>{label}</Text>
      <Text style={s.infoV} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function Field({ label, value, onChange, secure, keyboard, ltr, editable = true, big }: {
  label: string; value: string; onChange: (v: string) => void; secure?: boolean;
  keyboard?: 'email-address' | 'url' | 'number-pad'; ltr?: boolean; editable?: boolean; big?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <View>
      <Text style={[s.lbl, textRight]}>{label}</Text>
      <View>
        <TextInput
          value={value} onChangeText={onChange} secureTextEntry={secure && !show} keyboardType={keyboard}
          autoCapitalize="none" autoCorrect={false} editable={editable} maxLength={big ? 6 : undefined}
          style={[s.input, ltr || secure ? textLeft : textRight,
            secure && { paddingRight: 70 }, !editable && { backgroundColor: C.soft, color: C.muted },
            big && { fontSize: 26, letterSpacing: 8, textAlign: 'center', fontFamily: F.black }]} />
        {secure && (
          <Pressable onPress={() => setShow(!show)} style={s.eye} accessibilityLabel={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>
            <Text style={s.eyeT}>{show ? 'إخفاء' : 'إظهار'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function Btn({ label, onPress, ghost, danger, busy }: { label: string; onPress: () => void; ghost?: boolean; danger?: boolean; busy?: boolean }) {
  return (
    <Pressable onPress={busy ? undefined : onPress} style={({ pressed }) => [s.btn, ghost && s.ghost, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      {busy ? <ActivityIndicator color={ghost ? C.green2 : '#fff'} /> : <Text style={[s.btnT, ghost && { color: danger ? C.red : C.green2 }]}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5,20,14,0.55)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 560, maxHeight: '92%', backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  top: { backgroundColor: C.green, padding: 22, overflow: 'hidden' },
  title: { fontFamily: F.amiriBold, fontSize: 28, color: C.onGreen, textAlign: 'center' },
  sub: { fontFamily: F.body, fontSize: 14, color: C.onGreenMuted, textAlign: 'center', marginTop: 4 },
  tabs: { backgroundColor: C.soft, borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.green2 },
  tabT: { fontFamily: F.bold, fontSize: 15, color: C.green2 },
  lbl: { fontFamily: F.medium, fontSize: 13, color: C.muted, marginBottom: 6 },
  input: { minHeight: 48, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, fontFamily: F.body, fontSize: 16, color: C.ink, backgroundColor: C.card },
  eye: { position: 'absolute', right: 6, top: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: 10 },
  eyeT: { fontFamily: F.bold, fontSize: 13, color: C.green2 },
  err: { fontFamily: F.medium, color: C.red, fontSize: 14 },
  info: { fontFamily: F.medium, color: C.green, fontSize: 14, backgroundColor: '#e7f3ec', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#bfe0cd' },
  warn: { fontFamily: F.medium, color: '#7a4b0c', fontSize: 14, backgroundColor: '#fbf1dc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#ecd3a0' },
  note: { fontFamily: F.body, color: C.muted, fontSize: 13 },
  panel: { gap: 12, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  link: { alignSelf: 'center', minHeight: 40, justifyContent: 'center', paddingHorizontal: 10 },
  linkT: { fontFamily: F.bold, fontSize: 15, color: C.green2, textDecorationLine: 'underline' },
  btn: { minHeight: 50, borderRadius: 14, backgroundColor: C.green2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  ghost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.line },
  btnT: { fontFamily: F.black, fontSize: 16, color: '#fff', textAlign: 'center', width: '100%', paddingHorizontal: 4 },
  infoRow: { justifyContent: 'space-between', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  infoL: { fontFamily: F.medium, color: C.muted, fontSize: 14 },
  infoV: { fontFamily: F.bold, color: C.ink, fontSize: 15, flexShrink: 1 },
});
