import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { useStore } from '@/store/store';

const KEYS = ['profile', 'settings', 'workouts', 'customExercises', 'program', 'bodyweights', 'prefs'] as const;

export function snapshot() {
  const s = useStore.getState();
  return { app: 'ascend', version: 1, exportedAt: new Date().toISOString(), ...Object.fromEntries(KEYS.map((k) => [k, s[k]])) };
}

export async function exportBackup() {
  const json = JSON.stringify(snapshot());
  const name = `ascend-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(json);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Save Ascend backup', UTI: 'public.json' });
}

/** Returns number of workouts imported, or throws. */
export async function importBackup(): Promise<number> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return -1;
  const asset = res.assets[0];
  const text = Platform.OS === 'web' ? await (await fetch(asset.uri)).text() : await new File(asset.uri).text();
  const data = JSON.parse(text);
  if (data?.app !== 'ascend' || !Array.isArray(data.workouts)) throw new Error('That file is not an Ascend backup.');
  const patch = Object.fromEntries(KEYS.filter((k) => k in data).map((k) => [k, data[k]]));
  useStore.getState().importData(patch);
  return data.workouts.length;
}

/** CSV of every logged set, for spreadsheets. */
export async function exportCsv(nameOf: (id: string) => string) {
  const s = useStore.getState();
  const rows = [['date', 'workout', 'exercise', 'set_type', 'weight_kg', 'reps', 'seconds', 'rpe', 'rir', 'note']];
  for (const w of s.workouts) {
    if (w.deleted || !w.endedAt) continue;
    for (const e of w.exercises)
      for (const st of e.sets)
        rows.push([new Date(w.startedAt).toISOString(), w.name, nameOf(e.exerciseId), st.type, String(st.weightKg ?? ''), String(st.reps ?? ''), String(st.durationSec ?? ''), String(st.rpe ?? ''), String(st.rir ?? ''), e.note ?? '']);
  }
  const csv = rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n');
  const name = `ascend-sets-${new Date().toISOString().slice(0, 10)}.csv`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(csv);
  await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
}
