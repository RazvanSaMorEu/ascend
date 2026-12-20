import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { AscendNative } from '../../modules/ascend-native/src';
import { exportBackup, exportCsv, importBackup } from '@/lib/backup';
import { exerciseName } from '@/lib/exercises';
import { fmtWeight, fromDisplay, toDisplay } from '@/lib/math';
import { useStore } from '@/store/store';
import { Chip, Field, Row, Screen, Section, Segmented, T } from '@/ui/kit';
import { useSheet } from '@/ui/sheet';
import { tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function Settings() {
  const c = useColors();
  const s = useStore((x) => x.settings);
  const profile = useStore((x) => x.profile);
  const set = useStore((x) => x.setSettings);
  const sheet = useSheet();
  const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState(profile.name);
  const plates = s.units === 'kg' ? s.platesKg : s.platesLb;
  const allPlates = s.units === 'kg' ? [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5] : [45, 35, 25, 10, 5, 2.5, 1.25];

  const toggle = (label: string, value: boolean, onChange: (v: boolean) => void, subtitle?: string) => (
    <Row title={label} subtitle={subtitle} right={<Switch value={value} onValueChange={onChange} accessibilityLabel={label} />} />
  );

  return (
    <Screen>
      <Section title="Profile">
        <View style={{ padding: space.md, gap: space.md }}>
          <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" onSubmitEditing={() => useStore.getState().setProfile({ name })} />
          <Segmented options={[{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }]} value={profile.sex} onChange={(sex) => useStore.getState().setProfile({ sex })} />
          <Field
            label="Birth year"
            value={String(profile.birthYear)}
            onChangeText={(t) => {
              const y = parseInt(t, 10);
              if (y > 1930 && y < new Date().getFullYear() - 10) useStore.getState().setProfile({ birthYear: y });
            }}
            keyboardType="number-pad"
          />
        </View>
        <Row title="Bodyweight" value={fmtWeight(profile.bodyweightKg, s.units)} onPress={() => router.push('/bodyweight')} />
      </Section>

      <Section title="Language">
        <View style={{ padding: space.md }}>
          <Segmented
            options={[{ label: 'Follow phone', value: 'auto' }, { label: 'English', value: 'en' }, { label: 'Română', value: 'ro' }]}
            value={s.lang ?? 'auto'}
            onChange={(l) => set({ lang: l === 'auto' ? undefined : (l as 'en' | 'ro') })}
          />
        </View>
      </Section>

      <Section title="Units">
        <View style={{ padding: space.md }}>
          <Segmented
            options={[{ label: 'Kilograms', value: 'kg' }, { label: 'Pounds', value: 'lb' }]}
            value={s.units}
            onChange={(u) => set({ units: u, barKg: u === 'kg' ? 20 : fromDisplay(45, 'lb') })}
          />
        </View>
      </Section>

      <Section title="Logging" footer="RIR = reps left in the tank (0 = failure). RPE = effort out of 10. Either makes progression smarter; leave off to keep logging fastest.">
        <View style={{ padding: space.md, gap: 6 }}>
          <T v="footnote" color={c.text2}>Effort per set</T>
          <Segmented options={[{ label: 'Off', value: 'off' }, { label: 'RIR', value: 'rir' }, { label: 'RPE', value: 'rpe' }]} value={s.effort} onChange={(effort) => set({ effort })} />
        </View>
        {toggle('Start rest timer automatically', s.autoRest, (autoRest) => set({ autoRest }))}
        {toggle('Rest-over notification', s.restNotifications, (restNotifications) => set({ restNotifications }), 'Alerts you when rest ends, even with the phone locked')}
        {toggle('Keep screen on during workouts', s.keepAwake, (keepAwake) => set({ keepAwake }))}
        {toggle('Haptics', s.haptics, (haptics) => set({ haptics }))}
        <Row
          title="Default rest"
          value={`${s.defaultRestSec}s`}
          onPress={() =>
            sheet.open({
              title: 'Default rest between sets',
              actions: [60, 90, 120, 150, 180, 240].map((v) => ({ label: `${v}s`, selected: v === s.defaultRestSec, onPress: () => set({ defaultRestSec: v }) })),
            })
          }
        />
      </Section>

      <Section title={tr('Plates you have ({u})', { u: s.units })} footer="Used by the plate calculator and warm-ups.">
        <View style={{ padding: space.md, gap: space.md }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {allPlates.map((p) => (
              <Chip
                key={p}
                label={String(p)}
                selected={plates.includes(p)}
                onPress={() => {
                  const next = plates.includes(p) ? plates.filter((x) => x !== p) : [...plates, p].sort((a, b) => b - a);
                  set(s.units === 'kg' ? { platesKg: next } : { platesLb: next });
                }}
              />
            ))}
          </View>
          <Field
            label={tr('Bar weight ({u})', { u: s.units })}
            value={String(Math.round(toDisplay(s.barKg, s.units) * 10) / 10)}
            onChangeText={(t) => {
              const v = parseFloat(t.replace(',', '.'));
              if (v > 0) set({ barKg: fromDisplay(v, s.units) });
            }}
            keyboardType="decimal-pad"
          />
        </View>
      </Section>

      {AscendNative.available && <WidgetSection />}

      <Section title="Your data" footer="Everything is stored on this phone. Back up before deleting the app; sideloaded apps can be removed when the 7-day signature expires if you reinstall wrong.">
        <Row title="Export backup (.json)" onPress={() => exportBackup().catch((e) => setMsg(String(e)))} />
        <Row title="Export all sets (.csv)" onPress={() => exportCsv(exerciseName).catch((e) => setMsg(String(e)))} />
        <Row
          title="Import backup"
          onPress={() =>
            sheet.confirm('Import backup?', 'This replaces the data on this phone with the backup file.', 'Choose file', async () => {
              try {
                const n = await importBackup();
                if (n >= 0) setMsg(tr('Imported {n} workouts.', { n }));
              } catch (e) {
                setMsg(e instanceof Error ? e.message : String(e));
              }
            }, false)
          }
        />
        <Row title="Cloud & friends" onPress={() => router.push('/cloud')} />
        <Row
          title="Erase everything"
          destructive
          chevron={false}
          onPress={() => sheet.confirm('Erase all data?', 'Deletes every workout, your program and settings from this phone. This cannot be undone.', 'Erase everything', () => { useStore.getState().resetAll(); router.dismissTo('/onboarding'); })}
        />
      </Section>
      {msg && <T v="footnote" color={c.text2}>{msg}</T>}
      {sheet.element}
    </Screen>
  );
}

/** Shows whether the Home Screen widget can see the app's data on this install. */
function WidgetSection() {
  const [st, setSt] = useState(() => AscendNative.widgetStatus());
  const ok = !!st && (st.grantedGroups.length > 0 || st.keychainReadable);
  const detail = !st
    ? 'Status unavailable'
    : ok
      ? st.receivedAt ? tr('Last widget data confirmed · ') + new Date(st.receivedAt).toLocaleString(uiLocale()) : 'Waiting for the widget to read your data'
      : `Not linked. Profile groups: ${st.profileGroups.join(', ') || 'none'}; keychain: ${st.keychainGroup || 'none'}`;
  return (
    <Section
      title="Widget"
      footer="Tap to check again. Both the app and widget need the same shared storage after signing."
    >
      <Row title={ok ? st?.receivedAt ? 'Widget receipt' : 'Awaiting widget' : 'Widget not linked'} subtitle={detail} onPress={() => setSt(AscendNative.widgetStatus())} />
    </Section>
  );
}
