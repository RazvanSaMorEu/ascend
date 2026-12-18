import { useCallback, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic, T } from './kit';
import { space, useColors } from './theme';

export type SheetAction = { label: string; onPress: () => void; destructive?: boolean; selected?: boolean };
type SheetOpts = { title?: string; message?: string; actions: SheetAction[]; custom?: ReactNode };

/** Cross-platform action sheet / confirm dialog. Render `element` once in the screen. */
export function useSheet() {
  const [opts, setOpts] = useState<SheetOpts | null>(null);
  const open = useCallback((o: SheetOpts) => setOpts(o), []);
  const close = useCallback(() => setOpts(null), []);
  const confirm = useCallback(
    (title: string, message: string, label: string, onYes: () => void, destructive = true) =>
      setOpts({ title, message, actions: [{ label, onPress: onYes, destructive }] }),
    [],
  );
  const element = <Sheet opts={opts} onClose={close} />;
  return { element, open, close, confirm };
}

function Sheet({ opts, onClose }: { opts: SheetOpts | null; onClose: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!opts} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <View />
      </Pressable>
      <View style={[styles.wrap, { paddingBottom: insets.bottom + space.sm }]} pointerEvents="box-none">
        {opts && (
          <View style={{ gap: space.sm, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
            <View style={[styles.group, { backgroundColor: c.card }]}>
              {(opts.title || opts.message) && (
                <View style={[styles.head, { borderBottomColor: c.separator }]}>
                  {opts.title && <T v="footnote" weight="600" color={c.text2} center>{opts.title}</T>}
                  {opts.message && <T v="footnote" color={c.text2} center>{opts.message}</T>}
                </View>
              )}
              {opts.custom}
              {opts.actions.map((a, i) => (
                <Pressable
                  key={a.label + i}
                  accessibilityRole="button"
                  onPress={() => {
                    haptic('light');
                    onClose();
                    a.onPress();
                  }}
                  style={({ pressed }) => [
                    styles.action,
                    { backgroundColor: pressed ? c.fill : 'transparent', borderTopColor: c.separator, borderTopWidth: i === 0 && !opts.title && !opts.message ? 0 : StyleSheet.hairlineWidth },
                  ]}>
                  <T color={a.destructive ? c.red : c.tint} weight={a.selected ? '600' : '400'}>
                    {a.selected ? '✓ ' : ''}
                    {a.label}
                  </T>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.group, styles.action, { backgroundColor: pressed ? c.fill : c.card }]}>
              <T color={c.tint} weight="600">Cancel</T>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  wrap: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space.sm },
  group: { borderRadius: 14, overflow: 'hidden' },
  head: { padding: space.md, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  action: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
});
