import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SyncStatus, useStore } from '../store';
import { C, F, row, textRight } from '../theme';
import { Dedication } from './Dedication';
import { Arches, GeoPattern, GoldBar, GoldStar } from './Ornaments';

const label: Record<SyncStatus, string> = {
  local: 'محفوظ على هذا الجهاز — سجّل الدخول للمزامنة',
  idle: 'متصل بحسابك',
  syncing: 'جاري المزامنة…',
  ok: 'متزامن بين الجوال والكمبيوتر',
  error: 'تعذرت المزامنة — ستُعاد المحاولة',
  expired: 'انتهت الجلسة — اضغط لإعادة الدخول',
};
const dot: Record<SyncStatus, string> = { local: '#e2b84f', idle: '#e2b84f', syncing: '#e2b84f', ok: '#5fe0a0', error: '#f08a7e', expired: '#f08a7e' };

export function Header({ onAccount }: { onAccount: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { status, state, pending } = useStore();
  const wide = width >= 640;
  const roomy = width >= 1000; // مساحة كافية لوضع الإهداء في منتصف الترويسة

  return (
    <View style={[s.wrap, { paddingTop: insets.top + 18 }]}>
      <GeoPattern id="hdr" />
      <View style={[s.inner, { flexDirection: row }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.bsm, textRight]}>بسم الله الرحمن الرحيم</Text>
          <Text style={[s.title, textRight, { fontSize: wide ? 46 : 34 }]}>سجل الأذكار والعبادات</Text>
          <Text style={[s.ayah, textRight]}>﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾</Text>
          <View style={[s.chips, { flexDirection: row }]}>
            <View style={[s.sync, { flexDirection: row }]}>
              <View style={[s.dot, { backgroundColor: dot[status] }]} />
              <Text style={s.syncT}>{label[status]}{pending > 0 && state.auth ? ` (${pending})` : ''}</Text>
            </View>
            <Pressable onPress={onAccount} style={({ pressed }) => [s.acc, pressed && { opacity: 0.8 }]} accessibilityRole="button">
              <Text style={s.accT}>{state.auth?.expired ? 'إعادة تسجيل الدخول' : state.auth ? `حسابي: ${state.auth.name}` : 'تسجيل الدخول والمزامنة'}</Text>
            </Pressable>
            {Platform.OS === 'web' && (
              <Pressable onPress={() => Linking.openURL('/adhkar.apk').catch(() => {})} style={({ pressed }) => [s.apk, pressed && { opacity: 0.8 }]} accessibilityRole="link">
                <Text style={s.apkT}>تحميل تطبيق الأندرويد</Text>
              </Pressable>
            )}
          </View>
          {!roomy && <Dedication compact />}
        </View>
        {roomy && <Dedication />}
        {wide && <GoldStar size={Math.min(170, width * 0.16)} />}
      </View>
      <View style={{ marginTop: 18 }}><Arches /></View>
      <GoldBar height={6} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: C.green, overflow: 'hidden' },
  inner: { alignItems: 'center', gap: 20, paddingHorizontal: 18, maxWidth: 1240, width: '100%', alignSelf: 'center' },
  bsm: { fontFamily: F.amiri, fontSize: 22, color: '#e9cf87' },
  title: { fontFamily: F.amiriBold, color: C.onGreen, lineHeight: 58, marginTop: 2 },
  ayah: { fontFamily: F.amiri, fontSize: 17, color: '#d9e6dd' },
  chips: { flexWrap: 'wrap', gap: 10, marginTop: 14, alignItems: 'center' },
  sync: { alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(201,162,74,0.5)' },
  dot: { width: 9, height: 9, borderRadius: 5 },
  syncT: { fontFamily: F.medium, fontSize: 13, color: C.onGreen },
  acc: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.gold },
  apk: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: C.gold },
  apkT: { fontFamily: F.bold, fontSize: 14, color: C.goldLight },
  accT: { fontFamily: F.black, fontSize: 14, color: '#1e1606' },
});
