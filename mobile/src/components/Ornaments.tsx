import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Pattern, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C, F } from '../theme';

/** نقش هندسي إسلامي (نجمة ثمانية متكررة) يملأ خلفية أي عنصر */
export function GeoPattern({ opacity = 0.22, id = 'geo' }: { opacity?: number; id?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={80} height={80} patternUnits="userSpaceOnUse">
            <G fill="none" stroke={C.gold} strokeOpacity={opacity} strokeWidth={1.2}>
              <Rect x={22} y={22} width={36} height={36} />
              <Rect x={22} y={22} width={36} height={36} transform="rotate(45 40 40)" />
              <Circle cx={40} cy={40} r={8} />
              <Path d="M0 40h14M66 40h14M40 0v14M40 66v14" />
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** النجمة المذهّبة الكبيرة وفي وسطها لفظ الجلالة */
export function GoldStar({ size = 150 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <LinearGradient id="gs" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={C.goldPale} />
          <Stop offset="0.55" stopColor={C.gold} />
          <Stop offset="1" stopColor="#8a6a22" />
        </LinearGradient>
      </Defs>
      <Rect x={40} y={40} width={120} height={120} fill="url(#gs)" />
      <Rect x={40} y={40} width={120} height={120} fill="url(#gs)" transform="rotate(45 100 100)" />
      <Circle cx={100} cy={100} r={58} fill={C.green} stroke={C.goldPale} strokeWidth={3} />
      <Circle cx={100} cy={100} r={48} fill="none" stroke={C.gold} strokeWidth={1.5} strokeDasharray="4 5" />
      <SvgText x={100} y={118} textAnchor="middle" fontFamily={F.amiriBold} fontSize={50} fill={C.goldPale}>الله</SvgText>
    </Svg>
  );
}

/** نجمة صغيرة مرقّمة لبطاقات الأذكار */
export function NumberStar({ n, size = 34 }: { n: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 34 34">
      <Rect x={7} y={7} width={20} height={20} fill={C.gold} />
      <Rect x={7} y={7} width={20} height={20} fill={C.gold} transform="rotate(45 17 17)" />
      <Circle cx={17} cy={17} r={9} fill={C.green} />
      <SvgText x={17} y={21.5} textAnchor="middle" fontFamily={F.black} fontSize={13} fill="#fff">{n}</SvgText>
    </Svg>
  );
}

/** صف أقواس (محاريب) أسفل الترويسة */
export function Arches({ height = 30 }: { height?: number }) {
  return (
    <Svg width="100%" height={height} preserveAspectRatio="none">
      <Defs>
        <Pattern id="ar" width={60} height={height} patternUnits="userSpaceOnUse">
          <Path d={`M4 ${height}V${height * 0.6}Q4 4 30 2Q56 4 56 ${height * 0.6}V${height}`} fill="none" stroke={C.gold} strokeOpacity={0.55} strokeWidth={1.6} />
          <Circle cx={30} cy={height * 0.36} r={2} fill={C.goldLight} fillOpacity={0.7} />
        </Pattern>
      </Defs>
      <Rect width="100%" height={height} fill="url(#ar)" />
    </Svg>
  );
}

/** فاصل زخرفي بين الأقسام */
export function Divider() {
  return (
    <View style={{ alignItems: 'center', marginVertical: 18 }}>
      <Svg width={300} height={26} viewBox="0 0 300 26">
        <Path d="M0 13H118M182 13H300" stroke={C.gold} strokeWidth={1.4} />
        <G transform="translate(150 13)">
          <Rect x={-9} y={-9} width={18} height={18} fill={C.gold} />
          <Rect x={-9} y={-9} width={18} height={18} fill={C.gold} transform="rotate(45)" />
          <Circle r={5} fill={C.bg} />
        </G>
        <Circle cx={130} cy={13} r={3} fill={C.gold} />
        <Circle cx={170} cy={13} r={3} fill={C.gold} />
      </Svg>
    </View>
  );
}

/** شريط ذهبي متدرّج */
export function GoldBar({ height = 5 }: { height?: number }) {
  return (
    <Svg width="100%" height={height} preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="gb" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={C.gold} />
          <Stop offset="0.5" stopColor={C.goldLight} />
          <Stop offset="1" stopColor={C.gold} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height={height} fill="url(#gb)" />
    </Svg>
  );
}
