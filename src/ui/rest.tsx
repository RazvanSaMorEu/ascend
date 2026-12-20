import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { fmtClock } from '@/lib/math';
import { useStore } from '@/store/store';
import { haptic, Icon, ProgressBar, T } from './kit';
import { tr } from '@/lib/i18n';
import { useColors } from './theme';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: false, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Schedules a local "rest over" notification so you hear it with the phone locked. */
export function useRestNotifications() {
  const rest = useStore((s) => s.rest);
  const enabled = useStore((s) => s.settings.restNotifications);
  const idRef = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    (async () => {
      if (idRef.current) {
        await Notifications.cancelScheduledNotificationAsync(idRef.current).catch(() => {});
        idRef.current = null;
      }
      if (!rest || !enabled) return;
      const secs = Math.round((rest.endsAt - Date.now()) / 1000);
      if (secs < 3) return;
      const perm = await Notifications.getPermissionsAsync();
      if (!perm.granted) {
        if (!perm.canAskAgain) return;
        const req = await Notifications.requestPermissionsAsync();
        if (!req.granted) return;
      }
      if (cancelled) return;
      idRef.current = await Notifications.scheduleNotificationAsync({
        content: { title: tr('Rest over'), body: tr('Next set: {l}', { l: rest.label }), sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: secs },
      });
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [rest, enabled]);
}

export function useNow(active: boolean, ms = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

/** Floating rest timer shown at the bottom of the workout screen. */
export function RestBar() {
  const c = useColors();
  const rest = useStore((s) => s.rest);
  const adjust = useStore((s) => s.adjustRest);
  const stop = useStore((s) => s.stopRest);
  const now = useNow(!!rest);
  const left = rest ? (rest.endsAt - now) / 1000 : 0;
  const fired = useRef(false);
  useEffect(() => {
    if (!rest) {
      fired.current = false;
      return;
    }
    if (left <= 0 && !fired.current) {
      fired.current = true;
      haptic('success');
      const t = setTimeout(stop, 4000);
      return () => clearTimeout(t);
    }
  }, [left, rest, stop]);
  if (!rest) return null;
  const over = left <= 0;
  return (
    <View style={[styles.bar, { backgroundColor: c.card, borderColor: c.separator }]} accessibilityLiveRegion="polite">
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T v="title2" tabular color={over ? c.green : c.text}>{over ? 'Go!' : fmtClock(left)}</T>
          <T v="footnote" color={c.text2} numberOfLines={1} style={{ flexShrink: 1, marginLeft: 8 }}>{rest.label}</T>
        </View>
        <ProgressBar value={over ? 1 : 1 - left / rest.duration} color={over ? c.greenFill : c.tint} />
      </View>
      <Pressable onPress={() => adjust(-15)} accessibilityLabel="Subtract 15 seconds" style={[styles.btn, { backgroundColor: c.fill }]}>
        <T v="subhead" weight="600">−15</T>
      </Pressable>
      <Pressable onPress={() => adjust(15)} accessibilityLabel="Add 15 seconds" style={[styles.btn, { backgroundColor: c.fill }]}>
        <T v="subhead" weight="600">+15</T>
      </Pressable>
      <Pressable onPress={stop} accessibilityLabel="Skip rest" style={[styles.btn, { backgroundColor: c.tintSoft }]}>
        <Icon ios="forward.end.fill" web="skip_next" size={16} color={c.tint} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 12, right: 12, bottom: 24, flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 14, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  btn: { minWidth: 48, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});
