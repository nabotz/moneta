package app.moneta.widget

import android.os.Parcel
import android.os.Parcelable
import androidx.core.os.bundleOf
import expo.modules.notifications.notifications.interfaces.SchedulableNotificationTrigger
import expo.modules.notifications.notifications.triggers.ChannelAwareTrigger
import expo.modules.notifications.notifications.triggers.WeeklyTrigger
import java.util.Calendar
import java.util.Date

/** The neutral recurring alarm skips the occurrence covered by a separate dated reminder. */
internal class WeeklyFallbackTrigger(
  override val channelId: String?,
  val weekday: Int,
  val hour: Int,
  val minute: Int,
  val skipAt: Long
) : ChannelAwareTrigger(channelId), SchedulableNotificationTrigger {
  override fun toBundle() = bundleOf(
    "channelId" to channelId, "type" to "weekly", "weekday" to weekday,
    "hour" to hour, "minute" to minute, "skipAt" to skipAt
  )

  fun weekly() = WeeklyTrigger(channelId, weekday, hour, minute)

  override fun nextTriggerDate(): Date? {
    val next = weekly().nextTriggerDate() ?: return null
    if (next.time > skipAt) return next
    return Calendar.getInstance().apply {
      time = next
      add(Calendar.DATE, 7)
    }.time
  }

  override fun writeToParcel(parcel: Parcel, flags: Int) {
    parcel.writeString(channelId)
    parcel.writeInt(weekday)
    parcel.writeInt(hour)
    parcel.writeInt(minute)
    parcel.writeLong(skipAt)
  }

  companion object {
    private const val serialVersionUID = 1L

    @JvmField val CREATOR = object : Parcelable.Creator<WeeklyFallbackTrigger> {
      override fun createFromParcel(parcel: Parcel) = WeeklyFallbackTrigger(
        parcel.readString(), parcel.readInt(), parcel.readInt(), parcel.readInt(), parcel.readLong()
      )

      override fun newArray(size: Int) = arrayOfNulls<WeeklyFallbackTrigger>(size)
    }
  }
}
