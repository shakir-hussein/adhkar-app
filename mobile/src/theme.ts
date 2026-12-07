import { Platform, TextStyle } from 'react-native';

export const C = {
  green: '#0e4a36',
  green2: '#13603f',
  deep: '#0a3527',
  gold: '#c9a24a',
  goldLight: '#f0d98f',
  goldPale: '#f3dc95',
  goldDark: '#9a7623',
  bg: '#f8f6ef',
  card: '#ffffff',
  ink: '#13261e',
  muted: '#5d6f66',
  line: '#e4dccb',
  soft: '#f1ecdd',
  red: '#a3332b',
  thead: '#c9a088',
  onGreen: '#f6efd9',
  onGreenMuted: '#cfe0d5',
};

export const F = {
  amiri: 'Amiri_400Regular',
  amiriBold: 'Amiri_700Bold',
  body: 'Tajawal_400Regular',
  medium: 'Tajawal_500Medium',
  bold: 'Tajawal_700Bold',
  black: 'Tajawal_800ExtraBold',
};

/**
 * الاتجاه من اليمين لليسار — بطريقة ثابتة على كل الأجهزة:
 * نُبقي محرك التخطيط LTR (نفس الويب) ونبني الواجهة العربية يدويًا: صفوف معكوسة + نص لليمين.
 * وفي أول تشغيل قد يكون الجهاز ما زال على RTL، فنقيس الاتجاه الفعلي (setLayoutRTL) ونتكيّف معه.
 * القيم تُقرأ وقت الرسم (row / textRight) فتتحدث تلقائيًا.
 */
export let isRTL = false;
export let row: 'row' | 'row-reverse' = 'row-reverse';
export let textRight: TextStyle = { textAlign: 'right', writingDirection: 'rtl' };
export let textLeft: TextStyle = { textAlign: 'left', writingDirection: 'ltr' };

export function setLayoutRTL(rtl: boolean) {
  isRTL = rtl;
  row = rtl ? 'row' : 'row-reverse';
  // في وضع RTL: "auto" يعني بداية السطر = اليمين على أندرويد وآيفون
  textRight = rtl ? { textAlign: 'auto', writingDirection: 'rtl' } : { textAlign: 'right', writingDirection: 'rtl' };
  textLeft = rtl ? { textAlign: 'auto', writingDirection: 'ltr' } : { textAlign: 'left', writingDirection: 'ltr' };
}

export const shadow = Platform.select({
  web: { boxShadow: '0 8px 24px -14px rgba(14,74,54,.45)' } as object,
  default: { shadowColor: '#0e4a36', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
});
