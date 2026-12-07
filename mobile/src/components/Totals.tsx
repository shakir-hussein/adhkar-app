import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { DHIKR, fmt, Period, WorshipKey } from '../model';
import { C, F, row, textRight } from '../theme';
import { GeoPattern } from './Ornaments';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'day', label: 'اليوم المحدد' },
  { key: 'week', label: 'آخر ٧ أيام' },
  { key: 'month', label: 'هذا الشهر' },
  { key: 'all', label: 'الكل' },
];

export function TotalsPanel({ title, period, setPeriod, t, all, allTime }: {
  title: string; period: Period; setPeriod: (p: Period) => void; t: Record<WorshipKey, number>; all: number;
  allTime: Record<WorshipKey, number>;
}) {
  const { width } = useWindowDimensions();
  const cols = width >= 900 ? 3 : width >= 600 ? 2 : 1;
  const max = Math.max(1, ...DHIKR.map((w) => t[w.key] || 0));
  // التقدّم في الختمة الحالية: كل 30 جزءًا ختمة
  const juzAll = allTime.quranJuz || 0;
  const inKhatma = juzAll % 30;

  return (
    <View style={s.box}>
      <GeoPattern id="tot" opacity={0.12} />
      <View style={[s.head, { flexDirection: row }]}>
        <Text style={[s.title, textRight]}>{title}</Text>
        <View style={[s.per, { flexDirection: row }]}>
          {PERIODS.map((p) => (
            <Pressable key={p.key} onPress={() => setPeriod(p.key)} style={[s.pbtn, period === p.key && s.pbtnOn]} accessibilityState={{ selected: period === p.key }}>
              <Text style={[s.pbtnT, period === p.key && { color: '#1e1606' }]}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[s.big, { flexDirection: row }]}>
        <Text style={s.bigN} adjustsFontSizeToFit numberOfLines={1}>{fmt(all)}</Text>
        <Text style={s.bigL}>ذكرًا في الفترة المختارة</Text>
      </View>

      <View style={[s.bars, { flexDirection: row }]}>
        {DHIKR.map((w) => {
          const v = t[w.key] || 0;
          return (
            <View key={w.key} style={[s.bar, { width: `${100 / cols - 3}%`, flexDirection: row }]}>
              <Text style={[s.barL, textRight]} numberOfLines={1}>{w.name}</Text>
              <View style={s.track}><View style={[s.fill, { width: `${(v / max) * 100}%`, alignSelf: row === 'row' ? 'flex-start' : 'flex-end' }]} /></View>
              <Text style={s.barV}>{fmt(v)}</Text>
            </View>
          );
        })}
      </View>

      {/* القرآن الكريم */}
      <View style={s.qBox}>
        <Text style={[s.qTitle, textRight]}>القرآن الكريم</Text>
        <View style={[s.qRow, { flexDirection: row }]}>
          <QStat label="الأجزاء في الفترة" value={fmt(t.quranJuz || 0)} unit="جزء" />
          <QStat label="الختمات في الفترة" value={fmt(t.quranKhatma || 0)} unit="ختمة" />
          <QStat label="إجمالي الختمات" value={fmt(allTime.quranKhatma || 0)} unit="ختمة" />
        </View>
        <View style={[s.kRow, { flexDirection: row }]}>
          <Text style={s.kL}>الختمة الحالية</Text>
          <View style={s.track}><View style={[s.fill, { width: `${(inKhatma / 30) * 100}%`, alignSelf: row === 'row' ? 'flex-start' : 'flex-end' }]} /></View>
          <Text style={s.kV}>{fmt(inKhatma)} / {fmt(30)} جزء</Text>
        </View>
      </View>
    </View>
  );
}

function QStat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={s.qStat}>
      <Text style={s.qL}>{label}</Text>
      <Text style={s.qV}>{value} <Text style={s.qU}>{unit}</Text></Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: C.green, borderRadius: 22, padding: 20, overflow: 'hidden' },
  head: { justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  title: { fontFamily: F.amiriBold, fontSize: 28, color: C.onGreen },
  per: { flexWrap: 'wrap', gap: 6, flexShrink: 1, maxWidth: '100%' },
  pbtn: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(201,162,74,0.55)', justifyContent: 'center' },
  pbtnOn: { backgroundColor: C.gold, borderColor: C.gold },
  pbtnT: { fontFamily: F.bold, fontSize: 13, color: C.onGreen },
  big: { alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginVertical: 12 },
  bigN: { fontFamily: F.black, fontSize: 56, color: C.goldLight, lineHeight: 64 },
  bigL: { fontFamily: F.medium, fontSize: 15, color: C.onGreenMuted },
  bars: { flexWrap: 'wrap', columnGap: 24, rowGap: 12 },
  bar: { alignItems: 'center', gap: 10 },
  barL: { width: 118, fontFamily: F.medium, fontSize: 14, color: C.onGreen },
  track: { flex: 1, height: 10, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 9, backgroundColor: C.gold },
  qBox: { marginTop: 18, borderTopWidth: 1, borderTopColor: 'rgba(201,162,74,0.35)', paddingTop: 14, gap: 10 },
  qTitle: { fontFamily: F.amiriBold, fontSize: 22, color: C.goldLight },
  qRow: { flexWrap: 'wrap', gap: 10 },
  qStat: { flexGrow: 1, flexBasis: 150, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,162,74,0.35)', paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  qL: { fontFamily: F.medium, fontSize: 13, color: C.onGreenMuted },
  qV: { fontFamily: F.black, fontSize: 26, color: C.goldLight, marginTop: 2 },
  qU: { fontFamily: F.medium, fontSize: 14, color: C.onGreen },
  kRow: { alignItems: 'center', gap: 10 },
  kL: { fontFamily: F.medium, fontSize: 14, color: C.onGreen },
  kV: { fontFamily: F.black, fontSize: 14, color: C.goldLight, minWidth: 90, textAlign: 'center' },
  barV: { minWidth: 64, fontFamily: F.black, fontSize: 15, color: C.goldLight, textAlign: 'center' },
});
