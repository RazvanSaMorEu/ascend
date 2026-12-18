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

export type WidgetStatus = {
  profileGroups: string[];
  grantedGroups: string[];
  keychainGroup: string;
  receivedAt: number;
  keychainReadable: boolean;
  hasProfile: boolean;
};

type Native = {
  appGroup(): string;
  setWidgetData(json: string): number;
  widgetStatus(): WidgetStatus;
  activitiesEnabled(): boolean;
  syncActivity(p: ActivityPayload): Promise<void>;
  endActivity(): Promise<void>;
};

const native = Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('AscendNative') : null;

export const AscendNative = {
  available: !!native,
  /** Returns how many storage channels took the data (0 = the widget can't see it). */
  setWidgetData(data: unknown): number {
    try {
      return native?.setWidgetData(JSON.stringify(data)) ?? 0;
    } catch {
      return 0;
    }
  },
  widgetStatus(): WidgetStatus | null {
    try {
      return native?.widgetStatus() ?? null;
    } catch {
      return null;
    }
  },
  syncActivity(p: ActivityPayload) {
    return native?.syncActivity(p).catch(() => {});
  },
  endActivity() {
    return native?.endActivity().catch(() => {});
  },
};
export type { ActivityPayload };
