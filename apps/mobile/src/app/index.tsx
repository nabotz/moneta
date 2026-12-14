import { Redirect } from 'expo-router'

import { pendingWidgetSave } from '@/features/jar-pulse/data-access/widget-save-link'
import { hasSeenIntroduction } from '@/features/wallet/data-access/introduction-state'

export default function Index() {
  if (pendingWidgetSave.get()) return <Redirect href="/explore" />
  return <Redirect href={hasSeenIntroduction() ? '/explore' : '/intro'} />
}
