import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { C, F, row, textRight } from '../theme';

const photo = require('../../assets/father.png');

/** إهداء مختصر داخل الترويسة: صدقة جارية عن والد المبرمج — رحمه الله */
export function Dedication({ compact }: { compact?: boolean }) {
  const size = compact ? 66 : 96;
  return (
    <View style={[s.box, { flexDirection: row }, compact && s.boxCompact]}>
      <View style={[s.ring, { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 }]}>
        <Image source={photo} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel="صورة الوالد حسين عبد القادر رحمه الله" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.lead, textRight]}>صدقة جارية عن والدي</Text>
        <Text style={[s.name, textRight, compact && { fontSize: 22, lineHeight: 32 }]}>حسين عبد القادر</Text>
        <Text style={[s.dua, textRight, compact && { fontSize: 13, lineHeight: 21 }]}>
          اللهم اغفر له وارحمه، وأكرم نُزُله ووسّع مُدخَله، واجعل قبره روضةً من رياض الجنة
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    alignItems: 'center', gap: 14, maxWidth: 440, flexShrink: 1,
    backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(201,162,74,0.55)',
    borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14,
  },
  boxCompact: { maxWidth: '100%', marginTop: 14, gap: 12, paddingVertical: 10 },
  ring: { borderWidth: 2.5, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: C.deep },
  lead: { fontFamily: F.medium, fontSize: 13, color: C.goldLight },
  name: { fontFamily: F.amiriBold, fontSize: 28, lineHeight: 40, color: C.onGreen },
  dua: { fontFamily: F.amiri, fontSize: 15, lineHeight: 24, color: '#d9e6dd' },
});
