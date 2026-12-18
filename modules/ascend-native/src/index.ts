import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

type ActivityPayload = {
  name: string;
  startedAt: number;
  exercise: string;
  detail: string;
  doneSets: number;
  totalSets: number;
  restEndsAt?: number;
  restStartedAt?: number;
  restLabel?: string;
};

type Native = {
  appGroup(): string;
  setWidgetData(json: string): void;
  activitiesEnabled(): boolean;
  syncActivity(p: ActivityPayload): Promise<void>;
  endActivity(): Promise<void>;
};

const native = Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('AscendNative') : null;

export const AscendNative = {
  available: !!native,
  setWidgetData(data: unknown) {
    try {
      native?.setWidgetData(JSON.stringify(data));
    } catch {}
  },
  syncActivity(p: ActivityPayload) {
    return native?.syncActivity(p).catch(() => {});
  },
  endActivity() {
    return native?.endActivity().catch(() => {});
  },
};
export type { ActivityPayload };
