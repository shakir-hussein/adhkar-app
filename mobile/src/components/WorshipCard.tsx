import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { fmt, MAX_PER_ENTRY, parseCount } from '../model';
import { C, F, row, shadow } from '../theme';
import { NumberStar } from './Ornaments';

interface Props {
  index: number;
  name: string;
  phrase: string;
  value: number;
  dayTotal: number;
  width: number;
  steps: readonly number[];
  quran?: boolean;
  unit?: string;
  onChange: (v: number) => void;
}

const tap = () => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
};

export const WorshipCard = React.memo(function WorshipCard({ index, name, phrase, value, dayTotal, width, steps, quran, unit, onChange }: Props) {
  const has = value > 0;
  const compact = width < 250;
  const add = (n: number) => { tap(); onChange(Math.min(MAX_PER_ENTRY, value + n)); };

  return (
    <View style={[s.card, shadow, { width }, compact && { padding: 10 }, quran && s.cardQuran, has && s.cardOn]}>
      <View style={[s.topLine, quran && { backgroundColor: C.green2, opacity: 0.9 }]} />
      <View style={[s.head, { flexDirection: row }]}>
        <NumberStar n={fmt(index + 1)} />
        <Text style={[s.name, compact && { fontSize: 14 }]} numberOfLines={2}>{name}</Text>
      </View>
      <Text style={[s.phrase, compact && { fontSize: 14, minHeight: 40, lineHeight: 20 }]} numberOfLines={2}>{phrase}</Text>

      <TextInput
        value={value ? String(value) : ''}
        onChangeText={(t) => onChange(parseCount(t))}
        keyboardType="number-pad"
        placeholder={unit ? `عدد ${unit === 'جزء' ? 'الأجزاء' : 'الختمات'}` : 'العدد'}
        placeholderTextColor="#b7b09b"
        style={[s.num, compact && { fontSize: 21, minHeight: 48 }]}
        accessibilityLabel={`عدد ${name}`}
        selectTextOnFocus
      />

      <View style={[s.chips, { flexDirection: row }]}>
        {steps.map((n, i) => (
          <Chip key={n} label={`+${fmt(n)}`} onPress={() => add(n)} big={i === 0} full={compact && i === 0 && steps.length > 1} />
        ))}
        <Chip label={compact ? '×' : 'مسح'} onPress={() => onChange(0)} danger />
      </View>

      <View style={[s.foot, { flexDirection: row }]}>
        <Text style={s.footL}>في هذا اليوم</Text>
        <Text style={s.footV}>{fmt(dayTotal)}{unit ? ` ${unit}` : ''}</Text>
      </View>
    </View>
  );
});

function Chip({ label, onPress, danger, big, full }: { label: string; onPress: () => void; danger?: boolean; big?: boolean; full?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.chip, big && s.chipBig, full && { flexBasis: '100%' }, pressed && { transform: [{ scale: 0.95 }], backgroundColor: C.soft }]} accessibilityRole="button">
      <Text style={[s.chipT, danger && { color: C.red }, big && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, padding: 14, overflow: 'hidden' },
  cardOn: { borderColor: C.gold },
  cardQuran: { backgroundColor: '#f4faf6', borderColor: '#cfe3d7' },
  topLine: { position: 'absolute', top: 0, left: 22, right: 22, height: 3, backgroundColor: C.gold, opacity: 0.7, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  head: { alignItems: 'center', gap: 10 },
  name: { flex: 1, fontFamily: F.black, fontSize: 18, color: C.ink, textAlign: 'center' },
  phrase: { fontFamily: F.amiri, fontSize: 16, color: C.goldDark, textAlign: 'center', marginTop: 4, marginBottom: 10, minHeight: 44, lineHeight: 22 },
  num: { minHeight: 54, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.soft, textAlign: 'center', fontFamily: F.black, fontSize: 26, color: C.ink, paddingVertical: 6 },
  chips: { gap: 6, marginTop: 8, flexWrap: 'wrap' },
  chip: { flexGrow: 1, flexBasis: 0, minHeight: 44, paddingHorizontal: 2, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  chipBig: { backgroundColor: C.green2, borderColor: C.green2 },
  chipT: { fontFamily: F.bold, fontSize: 14, color: C.green2 },
  foot: { justifyContent: 'space-between', marginTop: 10 },
  footL: { fontFamily: F.body, fontSize: 13, color: C.muted },
  footV: { fontFamily: F.black, fontSize: 14, color: C.ink },
});
