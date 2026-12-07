import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AccountModal } from './components/AccountModal';
import { DateBar, PersonBar } from './components/Controls';
import { Dock } from './components/Dock';
import { Footer } from './components/Footer';
import { LogTable } from './components/LogTable';
import { Header } from './components/Header';
import { Divider } from './components/Ornaments';
import { Toast, useToast } from './components/Toast';
import { TotalsPanel } from './components/Totals';
import { WorshipCard } from './components/WorshipCard';
import { Counts, fmt, hasAny, inPeriod, isQuran, Period, stepsOf, sumCounts, today, totals, WORSHIPS, WorshipKey } from './model';
import { useStore } from './store';
import { C, F, row, textRight } from './theme';

const MAX_W = 1240;
const GAP = 12;

export function MainScreen() {
  const store = useStore();
  const { state, persons } = store;
  const { width } = useWindowDimensions();
  const [date, setDate] = useState(today());
  const [form, setForm] = useState<Counts>({});
  const [period, setPeriod] = useState<Period>('day');
  const [account, setAccount] = useState(false);
  const [dockH, setDockH] = useState(90);
  const [bump, setBump] = useState(0);
  const { toast, show, hide } = useToast();

  const personId = persons.some((p) => p.id === state.selectedPersonId) ? state.selectedPersonId : persons[0]?.id;
  const person = persons.find((p) => p.id === personId);

  // قراءات الاسم المختار (بدون المحذوفة) من الأحدث للأقدم
  const mine = useMemo(() => Object.values(state.entries)
    .filter((e) => e.personId === personId && !e.isDeleted)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [state.entries, personId]);

  const dayT = useMemo(() => totals(mine.filter((e) => e.date === date)), [mine, date]);
  const allT = useMemo(() => totals(mine), [mine]);
  const perT = useMemo(() => totals(mine.filter((e) => inPeriod(e.date, period, date))), [mine, period, date]);
  const current = sumCounts(form);

  const content = Math.min(width, MAX_W) - 28;
  const cols = content >= 1000 ? 4 : content >= 700 ? 3 : content >= 320 ? 2 : 1;
  const cardW = Math.floor((content - GAP * (cols - 1)) / cols);

  const setCount = useCallback((k: WorshipKey, v: number) => setForm((f) => ({ ...f, [k]: v })), []);

  const save = () => {
    if (!personId) { show('أضف اسمًا أولًا'); return; }
    if (!hasAny(form)) { show('أدخل عددًا في أحد الأذكار أو القرآن'); return; }
    const juz = form.quranJuz || 0, khatma = form.quranKhatma || 0;
    store.addEntry(personId, date, form);
    setForm({});
    setBump((b) => b + 1);
    const parts = [
      current ? `${fmt(current)} ذكرًا` : '',
      juz ? `${fmt(juz)} جزء` : '',
      khatma ? `${fmt(khatma)} ختمة` : '',
    ].filter(Boolean).join(' و');
    show(`تقبّل الله — حُفظت ${parts}`);
  };

  const delEntry = (id: string) => {
    store.setEntryDeleted(id, true);
    show('تم حذف القراءة', () => store.setEntryDeleted(id, false));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Header onAccount={() => setAccount(true)} />

        <View style={s.body}>
          <View style={[s.controls, { flexDirection: row }]}>
            <PersonBar toast={show} />
            <DateBar date={date} setDate={setDate} />
          </View>

          <View style={[s.secHead, { flexDirection: row }]}>
            <Text style={[s.h2, textRight]}>تسجيل قراءة {person ? `— ${person.name}` : 'جديدة'}</Text>
            <Text style={[s.hint, textRight]}>اكتب العدد أو استخدم الأزرار، ثم «حفظ القراءة»</Text>
          </View>
          <View style={[s.grid, { flexDirection: row }]}>
            {WORSHIPS.map((w, i) => (
              <WorshipCard
                key={w.key} index={i} name={w.name} phrase={w.phrase} width={cardW}
                value={form[w.key] || 0} dayTotal={dayT.t[w.key] || 0}
                steps={stepsOf(w)} quran={isQuran(w)} unit={'unit' in w ? w.unit : undefined}
                onChange={(v) => setCount(w.key, v)} />
            ))}
          </View>

          <Divider />
          <TotalsPanel title={person ? `مجاميع ${person.name}` : 'المجاميع'} period={period} setPeriod={setPeriod} t={perT.t} all={perT.all} allTime={allT.t} />

          <Divider />
          <LogTable entries={mine} onDelete={delEntry} toast={show} hasPerson={!!person} />
        </View>

        <Footer bottomSpace={dockH + 24} />
      </ScrollView>

      <View onLayout={(e) => setDockH(e.nativeEvent.layout.height)} style={s.dockWrap} pointerEvents="box-none">
        <Dock current={current} day={dayT.all} all={allT.all} bump={bump} onSave={save}
          dayLabel={date === today() ? 'مجموع اليوم' : `مجموع ${date}`} />
      </View>
      <Toast toast={toast} hide={hide} bottom={dockH + 12} />
      <AccountModal visible={account} onClose={() => setAccount(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  body: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 14, paddingTop: 18 },
  controls: { flexWrap: 'wrap', gap: 12 },
  secHead: { justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 24, marginBottom: 12 },
  h2: { fontFamily: F.amiriBold, fontSize: 28, color: C.ink },
  hint: { fontFamily: F.body, fontSize: 13, color: C.muted },
  grid: { flexWrap: 'wrap', gap: GAP },
  dockWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
