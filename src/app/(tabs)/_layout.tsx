import { Redirect } from 'expo-router';

import { useStore } from '@/store/store';
import AppTabs from '@/ui/tabs';

export default function TabsLayout() {
  const onboarded = useStore((s) => s.profile.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <AppTabs />;
}
