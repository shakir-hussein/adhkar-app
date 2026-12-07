import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmt } from '../model';
import { C, F, row } from '../theme';

/** العدّاد الثابت أسفل الشاشة: هذه القراءة / مجموع اليوم / الإجمالي الكلي + زر الحفظ */
export function Dock({ current, day, dayLabel, all, onSave, bump }: {
  current: number; day: number; dayLabel: string; all: number; onSave: () => void; bump: number;
}) {
  const insets = useSafeAreaInsets();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!bump) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.18, duration: 180, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
  }, [bump, scale]);

  return (
    <View style={[s.dock, { paddingBottom: 10 + insets.bottom }]}>
      <View style={[s.inner, { flexDirection: row }]}>
        <View style={[s.cnt, { flexDirection: row }]}>
          <Stat label="هذه القراءة" value={fmt(current)} />
          <Animated.View style={{ transform: [{ scale }] }}><Stat label={dayLabel} value={fmt(day)} /></Animated.View>
          <Animated.View style={{ transform: [{ scale }] }}><Stat label="الإجمالي الكلي" value={fmt(all)} gold /></Animated.View>
        </View>
        <Pressable onPress={onSave} style={({ pressed }) => [s.save, pressed && { opacity: 0.88 }]} accessibilityRole="button">
          <Text style={s.saveT}>{current ? `حفظ القراءة (${fmt(current)})` : 'حفظ القراءة'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <View style={{ alignItems: 'center', minWidth: 78 }}>
      <Text style={s.lbl}>{label}</Text>
      <Text style={[s.val, gold && { color: C.goldDark }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  dock: { backgroundColor: '#ffffff', borderTopWidth: 3, borderTopColor: C.gold, paddingTop: 10, paddingHorizontal: 12 },
  inner: { maxWidth: 1240, width: '100%', alignSelf: 'center', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  cnt: { gap: 14, flexGrow: 1, justifyContent: 'space-around' },
  lbl: { fontFamily: F.body, fontSize: 12, color: C.muted },
  val: { fontFamily: F.black, fontSize: 21, color: C.green2 },
  save: { flexGrow: 1, minWidth: 200, minHeight: 50, borderRadius: 14, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#b38a31' },
  saveT: { fontFamily: F.black, fontSize: 16, color: '#1e1606' },
});
