import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { C, F, row } from '../theme';

type T = { msg: string; undo?: () => void; id: number };

export function useToast() {
  const [t, setT] = useState<T>();
  const show = useCallback((msg: string, undo?: () => void) => setT({ msg, undo, id: Date.now() }), []);
  return { toast: t, show, hide: () => setT(undefined) };
}

export function Toast({ toast, hide, bottom }: { toast?: T; hide: () => void; bottom: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    Animated.timing(a, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    const h = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 220, useNativeDriver: true }).start(hide), toast.undo ? 6000 : 2800);
    return () => clearTimeout(h);
  }, [toast?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!toast) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[s.wrap, { bottom, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
      <Animated.View style={[s.box, { flexDirection: row }]}>
        <Text style={s.t}>{toast.msg}</Text>
        {toast.undo && (
          <Pressable onPress={() => { toast.undo?.(); hide(); }} style={s.u}><Text style={s.uT}>تراجع</Text></Pressable>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
  box: { backgroundColor: C.green, borderWidth: 1, borderColor: C.gold, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, alignItems: 'center', gap: 14, maxWidth: 520 },
  t: { fontFamily: F.medium, fontSize: 15, color: '#fff', flexShrink: 1 },
  u: { minHeight: 36, justifyContent: 'center' },
  uT: { fontFamily: F.black, color: C.goldLight, fontSize: 15 },
});
