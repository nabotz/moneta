package app.moneta.widget

import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.WeeklyTrigger
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MonetaWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MonetaWidget")

    AsyncFunction("setSnapshot") { snapshot: String? ->
      val context = checkNotNull(appContext.reactContext)
      MonetaWidgetProvider.publish(context, snapshot)
    }

    Function("hasWidget") {
      val context = checkNotNull(appContext.reactContext)
      MonetaWidgetProvider.widgetIds(context).isNotEmpty()
    }

    AsyncFunction("deferWeeklyFallback") { identifier: String, skipAt: Double? ->
      val delegate = ExpoSchedulingDelegate(checkNotNull(appContext.reactContext))
      val request = checkNotNull(delegate.getScheduledNotification(identifier))
      val scheduled = request.trigger
      val weekly = when (scheduled) {
        is WeeklyTrigger -> scheduled
        is WeeklyFallbackTrigger -> scheduled.weekly()
        else -> error("Jar fallback must use a weekly trigger")
      }
      val skipUntil = skipAt?.toLong()
      if ((scheduled as? WeeklyFallbackTrigger)?.skipAt != skipUntil) {
        val trigger = if (skipUntil == null) weekly else WeeklyFallbackTrigger(
          weekly.channelId, weekly.weekday, weekly.hour, weekly.minute, skipUntil
        )
        delegate.scheduleNotification(NotificationRequest(identifier, request.content, trigger))
      }
    }
  }
}
