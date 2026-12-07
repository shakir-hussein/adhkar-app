import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { DEVELOPER } from '../config';
import { C, F, row } from '../theme';
import { GeoPattern, GoldBar } from './Ornaments';

/** تذييل البرنامج: اسم المبرمج + الجوال + الإيميل */
export function Footer({ bottomSpace }: { bottomSpace: number }) {
  return (
    <View style={s.ft}>
      <GoldBar />
      <GeoPattern id="ftr" opacity={0.16} />
      <View style={[s.inner, { paddingBottom: bottomSpace }]}>
        <Text style={s.by}>برمجة وتصميم {DEVELOPER.nameAr}</Text>
        <Text style={s.en}>Designed & developed by {DEVELOPER.nameEn}</Text>
        <View style={[s.ct, { flexDirection: row }]}>
          <Contact icon="phone" label={`الجوال: ${DEVELOPER.phone}`} onPress={() => Linking.openURL(`tel:${DEVELOPER.phoneIntl}`).catch(() => {})} />
          <Contact icon="mail" label={`الإيميل: ${DEVELOPER.email}`} onPress={() => Linking.openURL(`mailto:${DEVELOPER.email}`).catch(() => {})} />
        </View>
        <Text style={s.du}>اللهم اجعله في ميزان حسناتنا</Text>
      </View>
    </View>
  );
}

function Contact({ icon, label, onPress }: { icon: 'phone' | 'mail'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, { flexDirection: row }, pressed && { opacity: 0.8 }]} accessibilityRole="link">
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#e6c777" strokeWidth={2}>
        {icon === 'phone'
          ? <><Rect x={6} y={2} width={12} height={20} rx={3} /><Path d="M11 18h2" /></>
          : <><Rect x={2} y={5} width={20} height={14} rx={2} /><Path d="M2 7l10 7 10-7" /></>}
      </Svg>
      <Text style={s.btnT}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  ft: { backgroundColor: C.green, overflow: 'hidden', marginTop: 28 },
  inner: { alignItems: 'center', paddingTop: 30, paddingHorizontal: 16 },
  by: { fontFamily: F.amiriBold, fontSize: 21, color: C.goldLight, textAlign: 'center' },
  en: { fontFamily: F.body, fontSize: 13, color: C.onGreenMuted, marginTop: 2, marginBottom: 16, textAlign: 'center' },
  ct: { flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  btn: { alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,162,74,0.6)', backgroundColor: 'rgba(255,255,255,0.06)' },
  btnT: { fontFamily: F.bold, fontSize: 15, color: '#fff' },
  du: { fontFamily: F.amiri, fontSize: 17, color: '#d9e6dd', marginTop: 18 },
});
