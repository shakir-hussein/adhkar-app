import * as Clipboard from 'expo-clipboard';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Entry, fmt, sumCounts, totals, WORSHIPS } from '../model';
import { C, F, row, textRight } from '../theme';

const COL = 92;
const DATE_COL = 104;
const ACT_COL = 64;

export function LogTable({ entries, onDelete, toast, hasPerson }: {
  entries: Entry[]; onDelete: (id: string) => void; toast: (m: string) => void; hasPerson: boolean;
}) {
  const [armed, setArmed] = useState<{ id: string; at: number }>();
  const [limit, setLimit] = useState(60);
  const scroller = useRef<ScrollViewInstance>(null);
  const shown = entries.slice(0, limit);
  const all = totals(entries);

  const copy = async () => {
    if (!entries.length) { toast('لا توجد بيانات للنسخ'); return; }
    const lines = [
      ['التاريخ', ...WORSHIPS.map((w) => w.name), 'مجموع الأذكار'].join('\t'),
      ...entries.map((e) => [e.date, ...WORSHIPS.map((w) => e.counts[w.key] || 0), sumCounts(e.counts)].join('\t')),
    ];
    try { await Clipboard.setStringAsync(lines.join('\n')); toast('تم النسخ — الصقه في Excel مباشرة'); }
    catch { toast('تعذر النسخ'); }
  };

  const del = (id: string) => {
    if (!armed || armed.id !== id || Date.now() - armed.at > 4000) { setArmed({ id, at: Date.now() }); return; }
    setArmed(undefined);
    onDelete(id);
  };

  return (
    <View>
      <View style={[s.head, { flexDirection: row }]}>
        <Text style={[s.h2, textRight]}>سجل القراءات</Text>
        <Pressable onPress={copy} style={s.copy}><Text style={s.copyT}>نسخ الجدول إلى Excel</Text></Pressable>
      </View>

      {!hasPerson ? (
        <View style={s.empty}><Text style={s.emptyT}>ابدأ بإضافة اسم من الأعلى، ثم سجّل أول قراءة.</Text></View>
      ) : entries.length === 0 ? (
        <View style={s.empty}><Text style={s.emptyT}>لا توجد قراءات بعد لهذا الاسم. سجّل أول قراءة من البطاقات بالأعلى.</Text></View>
      ) : (
        <ScrollView
          ref={scroller} horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}
          // عمود التاريخ على اليمين: نبدأ العرض من اليمين عندما لا يكون الاتجاه RTL أصليًا (الويب)
          onContentSizeChange={() => { if (row === 'row-reverse') scroller.current?.scrollToEnd({ animated: false }); }}>
          <View style={s.table}>
            <View style={[s.tr, s.thead, { flexDirection: row }]}>
              <Text style={[s.th, { width: DATE_COL }]}>التاريخ</Text>
              {WORSHIPS.map((w) => <Text key={w.key} style={[s.th, { width: COL }]} numberOfLines={2}>{w.name}</Text>)}
              <Text style={[s.th, { width: COL }]}>مجموع الأذكار</Text>
              <Text style={[s.th, { width: ACT_COL }]} />
            </View>
            {shown.map((e, i) => (
              <View key={e.id} style={[s.tr, { flexDirection: row }, i % 2 === 1 && { backgroundColor: '#fbf9f3' }]}>
                <Text style={[s.td, s.bold, { width: DATE_COL }]}>{e.date}</Text>
                {WORSHIPS.map((w) => <Text key={w.key} style={[s.td, { width: COL }]}>{e.counts[w.key] ? fmt(e.counts[w.key]) : '—'}</Text>)}
                <Text style={[s.td, s.sum, { width: COL }]}>{fmt(sumCounts(e.counts))}</Text>
                <Pressable onPress={() => del(e.id)} style={[s.delB, { width: ACT_COL }]}>
                  <Text style={s.delT}>{armed?.id === e.id ? 'تأكيد؟' : 'حذف'}</Text>
                </Pressable>
              </View>
            ))}
            <View style={[s.tr, s.tfoot, { flexDirection: row }]}>
              <Text style={[s.td, s.bold, { width: DATE_COL }]}>الإجمالي</Text>
              {WORSHIPS.map((w) => <Text key={w.key} style={[s.td, s.sum, { width: COL }]}>{fmt(all.t[w.key])}</Text>)}
              <Text style={[s.td, s.sum, { width: COL }]}>{fmt(all.all)}</Text>
              <View style={{ width: ACT_COL }} />
            </View>
          </View>
        </ScrollView>
      )}
      {entries.length > limit && (
        <Pressable onPress={() => setLimit(limit + 60)} style={s.more}><Text style={s.copyT}>عرض المزيد ({fmt(entries.length - limit)})</Text></Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  head: { justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  h2: { fontFamily: F.amiriBold, fontSize: 28, color: C.ink },
  copy: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, justifyContent: 'center', backgroundColor: C.card },
  copyT: { fontFamily: F.bold, fontSize: 14, color: C.green2 },
  empty: { padding: 26, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, backgroundColor: C.card },
  emptyT: { fontFamily: F.body, fontSize: 15, color: C.muted, textAlign: 'center' },
  table: { borderRadius: 14, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, flexGrow: 1 },
  tr: { borderBottomWidth: 1, borderBottomColor: C.line, alignItems: 'center', minHeight: 46 },
  thead: { backgroundColor: C.thead },
  tfoot: { backgroundColor: C.soft },
  th: { fontFamily: F.bold, fontSize: 13, color: '#2b1b10', textAlign: 'center', paddingHorizontal: 6, paddingVertical: 8 },
  td: { fontFamily: F.body, fontSize: 14, color: C.ink, textAlign: 'center', paddingHorizontal: 6 },
  bold: { fontFamily: F.bold },
  sum: { fontFamily: F.black, color: C.green2 },
  delB: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  delT: { fontFamily: F.bold, fontSize: 13, color: C.red },
  more: { alignSelf: 'center', marginTop: 12, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' },
});
