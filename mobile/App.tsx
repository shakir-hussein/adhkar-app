import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold } from '@expo-google-fonts/tajawal';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, I18nManager, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MainScreen } from './src/MainScreen';
import { StoreProvider, useStore } from './src/store';
import { C, setLayoutRTL } from './src/theme';

// نثبّت محرك التخطيط على LTR ونبني الاتجاه العربي يدويًا (يأخذ أثره من التشغيل التالي)
if (Platform.OS !== 'web') {
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
}
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.lang = 'ar';
  document.title = 'سجل الأذكار والعبادات';
}

/** يقيس اتجاه التخطيط الفعلي: إذا ظهر العنصر الأول يمين الثاني فالجهاز في وضع RTL */
function DirectionProbe({ onResult }: { onResult: (rtl: boolean) => void }) {
  const xs: (number | undefined)[] = [undefined, undefined];
  const done = (i: number, x: number) => {
    xs[i] = x;
    if (xs[0] !== undefined && xs[1] !== undefined) onResult(xs[0] > xs[1]);
  };
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width: 40, height: 2, flexDirection: 'row', opacity: 0 }} pointerEvents="none">
      <View style={{ width: 10, height: 2 }} onLayout={(e) => done(0, e.nativeEvent.layout.x)} />
      <View style={{ width: 10, height: 2 }} onLayout={(e) => done(1, e.nativeEvent.layout.x)} />
    </View>
  );
}

function Gate() {
  const { ready } = useStore();
  const [dirKnown, setDirKnown] = useState(Platform.OS === 'web');
  if (!dirKnown) {
    return (
      <View style={{ flex: 1 }}>
        <Splash />
        <DirectionProbe onResult={(rtl) => { setLayoutRTL(rtl); setDirKnown(true); }} />
      </View>
    );
  }
  if (!ready) return <Splash />;
  return <MainScreen />;
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={C.gold} size="large" />
    </View>
  );
}

export default function App() {
  const [loaded, fontError] = useFonts({ Amiri_400Regular, Amiri_700Bold, Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {loaded || fontError ? (
        <StoreProvider><Gate /></StoreProvider>
      ) : <Splash />}
    </SafeAreaProvider>
  );
}
