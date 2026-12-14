import { Button } from 'heroui-native/button'
import { Text, useWindowDimensions, View } from 'react-native'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiPanel } from '@/features/shell/ui/shell-ui-lighting'
import { typography } from '@/theme/typography'

import { formatCents, formatWeekday } from './jar-ui-format'
import type { JarUiNextSave, JarUiPlan, JarUiReminder } from './jar-ui-types'

type NextSaveProps = {
  hidden?: boolean
  logoPath?: string
  nextSave: JarUiNextSave
  plan: JarUiPlan
  reminder: JarUiReminder
  onReviewBuy(next: JarUiNextSave): void
  onRetry(): void
  onRequestReminderPermission?(): void
}

/**
 * One sentence about the next manual save, then the action that places it.
 * Only `ready` offers the button. Every other state says what is missing and
 * what the user can do about it.
 */
export function JarUiNextSaveBlock({
  logoPath,
  hidden = false,
  nextSave,
  plan,
  reminder,
  onReviewBuy,
  onRetry,
  onRequestReminderPermission,
}: NextSaveProps) {
  const day = formatWeekday(plan.weekday)

  const { fontScale, width } = useWindowDimensions()
  const stacked = width / fontScale < 365
  if (nextSave.state === 'ready' || nextSave.state === 'in-review' || nextSave.state === 'confirmed') {
    const amount = formatCents(nextSave.amountCents).replace(/\.00$/, '')
    const confirmed = nextSave.state === 'confirmed'
    const reserved = nextSave.state === 'in-review'
    const date = nextSave.nextDateIso ? new Date(nextSave.nextDateIso) : null
    const dayLabel =
      date && Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
        : day
    const action = reserved ? `Continue ${hidden ? '' : amount + ' '}save` : `Save ${hidden ? '' : amount + ' '}now`
    return (
      <View className="gap-2">
        <ShellUiPanel className={stacked ? 'gap-3 p-3.5' : 'flex-row items-center gap-2.5 p-3.5'}>
          <View className="flex-1 flex-row items-center gap-2.5">
            <ExploreUiCompanyMark symbol={nextSave.symbol} logoPath={logoPath} size={32} tile={36} />
            <View className="flex-1">
              <Text className="text-foreground" style={typography.compact}>
                {confirmed ? 'Saved in' : reserved ? 'Continue save in' : 'Next save in'} {nextSave.name}
              </Text>
              <Text className="text-moneta-secondary" style={typography.caption}>
                {confirmed ? 'Saved this week' : reserved ? 'Awaiting approval' : dayLabel}
              </Text>
            </View>
          </View>
          {!confirmed ? <ShellUiAction compact gold label={action} onPress={() => onReviewBuy(nextSave)} /> : null}
        </ShellUiPanel>
        <ReminderNote reminder={reminder} plan={plan} onRequestReminderPermission={onRequestReminderPermission} />
      </View>
    )
  }

  const sentence =
    hidden && nextSave.state === 'below-minimum'
      ? 'This week is below the $1 minimum and carries over to next week.'
      : describeUnavailableSave(nextSave)
  if (!sentence) return null
  const canRetry = nextSave.state === 'error' || nextSave.state === 'stale' || nextSave.state === 'unpriced'

  return (
    <View className="gap-3">
      <Text className="text-foreground" style={typography.body}>
        {sentence}
      </Text>
      {canRetry ? (
        <View>
          <Button className="min-h-12 rounded-xl" variant="outline" onPress={onRetry}>
            Check again
          </Button>
        </View>
      ) : null}
      <ReminderNote reminder={reminder} plan={plan} onRequestReminderPermission={onRequestReminderPermission} />
    </View>
  )
}

function describeUnavailableSave(nextSave: JarUiNextSave): string | null {
  switch (nextSave.state) {
    case 'loading':
      return "Checking your holdings before this week's save."
    case 'confirmed':
      return `${formatCents(nextSave.amountCents)} of ${nextSave.name} is in for this week.`
    case 'empty-plan':
      return 'Set a weekly amount and your mix to start saving.'
    case 'below-minimum':
      return `This week has ${formatCents(nextSave.availableCents)}, below the $1 minimum. It carries over to next week.`
    case 'no-eligible-asset':
      return nextSave.message ?? 'None of your picks can be bought on Solana right now. Check the mix.'
    case 'stale':
      return nextSave.message
    case 'unpriced':
      return 'Some prices are missing, so the next save waits until they load.'
    case 'error':
      return nextSave.message ?? 'Your holdings could not be read for the next save.'
    default:
      return null
  }
}

function ReminderNote({
  reminder,
  plan,
  onRequestReminderPermission,
}: {
  reminder: JarUiReminder
  plan: JarUiPlan
  onRequestReminderPermission?(): void
}) {
  const day = formatWeekday(plan.weekday)
  if (reminder.state === 'scheduled') {
    return (
      <Text className="text-muted" style={typography.caption}>
        {`We remind you every ${day} to review this save.`}
      </Text>
    )
  }
  if (reminder.state === 'permission-required' && onRequestReminderPermission) {
    return (
      <View className="gap-2">
        <Text className="text-muted" style={typography.caption}>
          {`Allow notifications and we remind you every ${day}. Save now works either way.`}
        </Text>
        <View>
          <Button className="min-h-11 rounded-xl" size="sm" variant="ghost" onPress={onRequestReminderPermission}>
            Allow reminders
          </Button>
        </View>
      </View>
    )
  }
  if (reminder.state === 'denied') {
    return (
      <Text className="text-muted" style={typography.caption}>
        Notifications are off for Moneta. Open the Jar when you want to save.
      </Text>
    )
  }
  if (reminder.state === 'error' || reminder.state === 'unavailable') {
    return (
      <Text className="text-muted" style={typography.caption}>
        {reminder.message ?? 'Reminders could not be set. Save now still works.'}
      </Text>
    )
  }
  return null
}
