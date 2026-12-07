import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { addDays, gregorianLabel, hijriLabel, today } from '../model';
import { useStore } from '../store';
import { C, F, row, shadow, textRight } from '../theme';

/** اختيار الاسم + إضافة اسم جديد + حذف الاسم */
export function PersonBar({ toast }: { toast: (m: string, undo?: () => void) => void }) {
  const { persons, state, select, addPerson, removePerson } = useStore();
  const [name, setName] = useState('');
  const [armed, setArmed] = useState(0);
  const sel = state.selectedPersonId;
  const current = persons.find((p) => p.id === sel);

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (persons.some((p) => p.name === n)) { toast('هذا الاسم موجود مسبقًا'); return; }
    addPerson(n);
    setName('');
    toast(`تمت إضافة «${n}»`);
  };

  const del = () => {
    if (!current) return;
    if (Date.now() - armed > 4000) { setArmed(Date.now()); return; }
    setArmed(0);
    removePerson(current.id, true);
    select(persons.find((p) => p.id !== current.id)?.id);
    toast('تم حذف الاسم (تبقى قراءاته محفوظة)', () => { removePerson(current.id, false); select(current.id); });
  };

  return (
    <View style={[s.box, shadow]}>
      <Text style={[s.lbl, textRight]}>الاسم</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: row, gap: 8, paddingVertical: 2, flexGrow: 1 }}>
        {persons.length === 0 && <Text style={[s.hint, textRight]}>أضف اسمك أو أسماء أفراد العائلة لتسجيل أذكارهم</Text>}
        {persons.map((p) => {
          const on = p.id === sel;
          return (
            <Pressable key={p.id} onPress={() => { select(p.id); setArmed(0); }} style={[s.pchip, on && s.pchipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[s.pchipT, on && { color: '#1e1606' }]}>{p.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[s.addRow, { flexDirection: row }]}>
        <TextInput
          value={name} onChangeText={setName} onSubmitEditing={add} placeholder="إضافة اسم جديد…" placeholderTextColor="#9aa89f"
          maxLength={40} style={[s.input, textRight]} returnKeyType="done" />
        <Pressable onPress={add} style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} accessibilityRole="button">
          <Text style={s.btnT}>إضافة</Text>
        </Pressable>
      </View>
      {current && (
        <Pressable onPress={del} style={{ alignSelf: row === 'row' ? 'flex-start' : 'flex-end', paddingVertical: 8 }}>
          <Text style={s.del}>{armed && Date.now() - armed < 4000 ? 'اضغط مرة أخرى لتأكيد الحذف' : `حذف الاسم «${current.name}»`}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** التاريخ الميلادي والهجري مع التنقل بين الأيام */
export function DateBar({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const isToday = date === today();
  const hijri = hijriLabel(date);
  return (
    <View style={[s.box, shadow, { flexDirection: row, alignItems: 'center', gap: 10 }]}>
      <Pressable onPress={() => setDate(addDays(date, -1))} style={s.nav} accessibilityLabel="اليوم السابق"><Text style={s.navT}>›</Text></Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={s.lbl}>تاريخ القراءة</Text>
        <Text style={s.date}>{gregorianLabel(date)}</Text>
        {!!hijri && <Text style={s.hijri}>{hijri} هـ</Text>}
        {!isToday && (
          <Pressable onPress={() => setDate(today())} style={s.todayBtn}><Text style={s.todayT}>الرجوع لليوم</Text></Pressable>
        )}
      </View>
      <Pressable onPress={() => !isToday && setDate(addDays(date, 1))} style={[s.nav, isToday && { opacity: 0.35 }]} accessibilityLabel="اليوم التالي"><Text style={s.navT}>‹</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, padding: 14, flexGrow: 1, flexShrink: 0, flexBasis: 300, maxWidth: '100%' },
  lbl: { fontFamily: F.medium, fontSize: 13, color: C.muted, marginBottom: 6 },
  hint: { fontFamily: F.body, fontSize: 14, color: C.muted, paddingVertical: 8 },
  pchip: { minHeight: 42, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, justifyContent: 'center', backgroundColor: C.soft },
  pchipOn: { backgroundColor: C.gold, borderColor: C.gold },
  pchipT: { fontFamily: F.bold, fontSize: 15, color: C.green },
  addRow: { gap: 8, marginTop: 10 },
  input: { flex: 1, minHeight: 46, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, fontFamily: F.body, fontSize: 16, color: C.ink, backgroundColor: C.card },
  btn: { minHeight: 46, paddingHorizontal: 20, borderRadius: 12, backgroundColor: C.green2, justifyContent: 'center' },
  btnT: { fontFamily: F.bold, color: '#fff', fontSize: 15 },
  del: { fontFamily: F.medium, fontSize: 13, color: C.red },
  nav: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  navT: { fontSize: 28, color: C.green, lineHeight: 30, fontFamily: F.bold },
  date: { fontFamily: F.black, fontSize: 17, color: C.ink, textAlign: 'center' },
  hijri: { fontFamily: F.amiri, fontSize: 16, color: C.goldDark, marginTop: 2 },
  todayBtn: { marginTop: 6, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: C.soft },
  todayT: { fontFamily: F.bold, fontSize: 12, color: C.green },
});
