package app.moneta.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.format.DateFormat
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Date

class MonetaWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    if (ids.isNotEmpty()) manager.updateAppWidget(ids, render(context))
  }

  companion object {
    private const val STORE = "moneta_widget"
    private const val SNAPSHOT = "snapshot"
    private const val JAR = "moneta://jar"
    private const val WIDGET_ATTRIBUTION_LABEL = "Source: CoinGecko"
    private const val MAX_AGE_MS = 7_200_000L
    private const val STATUS_SIZE_SP = 23f
    private const val AMOUNT_SIZE_SP = 38f

    fun widgetIds(context: Context): IntArray =
      AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, MonetaWidgetProvider::class.java))

    fun publish(context: Context, snapshot: String?) {
      val saved = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
        .edit().putString(SNAPSHOT, snapshot).commit()
      check(saved) { "Could not save Moneta widget data" }
      val ids = widgetIds(context)
      if (ids.isNotEmpty()) AppWidgetManager.getInstance(context).updateAppWidget(ids, render(context))
    }

    private fun render(context: Context): RemoteViews {
      val view = RemoteViews(context.packageName, R.layout.moneta_widget)
      val encoded = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(SNAPSHOT, null)
      val data = encoded?.let { runCatching { JSONObject(it) }.getOrNull() }
      val openJar = context.getString(R.string.moneta_widget_open)
      // Launcher can reapply the new RemoteViews to its existing inflated layout.
      view.setViewVisibility(R.id.moneta_caption, View.GONE)
      view.setViewVisibility(R.id.moneta_subtitle, View.GONE)
      view.setViewVisibility(R.id.moneta_action, View.GONE)
      view.setViewVisibility(R.id.moneta_market, View.GONE)
      view.removeAllViews(R.id.moneta_columns)
      view.setTextViewText(R.id.moneta_title, openJar)
      view.setTextViewTextSize(R.id.moneta_title, TypedValue.COMPLEX_UNIT_SP, STATUS_SIZE_SP)
      view.setOnClickPendingIntent(R.id.moneta_header, open(context, JAR))
      view.setContentDescription(R.id.moneta_header, openJar)
      if (data == null) return view

      view.setTextViewText(R.id.moneta_caption, data.optString("caption"))
      view.setTextViewText(R.id.moneta_title, data.optString("title").ifBlank { openJar })
      view.setViewVisibility(R.id.moneta_caption, View.VISIBLE)
      view.setContentDescription(R.id.moneta_header, data.optString("description").ifBlank { openJar })
      val subtitle = data.optString("subtitle")
      if (subtitle.isNotBlank()) {
        view.setViewVisibility(R.id.moneta_subtitle, View.VISIBLE)
        view.setTextViewText(R.id.moneta_subtitle, subtitle)
        view.setTextViewTextSize(R.id.moneta_title, TypedValue.COMPLEX_UNIT_SP, AMOUNT_SIZE_SP)
      }
      data.optJSONObject("action")?.let { action ->
        view.setViewVisibility(R.id.moneta_action, View.VISIBLE)
        view.setTextViewText(R.id.moneta_action_label, action.optString("label"))
        view.setContentDescription(R.id.moneta_action, action.optString("description"))
        view.setOnClickPendingIntent(R.id.moneta_action, open(context, action.optString("url")))
      }

      val columns = data.optJSONArray("columns")
      val quotes = (0 until minOf(columns?.length() ?: 0, 3)).mapNotNull { columns?.optJSONObject(it) }
      if (quotes.isEmpty()) return view

      view.setViewVisibility(R.id.moneta_market, View.VISIBLE)
      for (quote in quotes) {
        val changeColor = when (quote.optInt("direction")) {
          1 -> Color.rgb(61, 214, 140)
          -1 -> Color.rgb(255, 107, 107)
          else -> context.getColor(R.color.moneta_widget_text)
        }
        val flags = Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
        val priceColor = ForegroundColorSpan(context.getColor(R.color.moneta_widget_secondary))
        val text = SpannableStringBuilder()
          .append(quote.optString("symbol"), StyleSpan(Typeface.BOLD), flags)
          .append(" ")
          .append(quote.optString("price"), priceColor, flags)
          .append(" ")
          .append(quote.optString("change"), ForegroundColorSpan(changeColor), flags)
        val cell = RemoteViews(context.packageName, R.layout.moneta_widget_column)
        cell.setTextViewText(R.id.moneta_column, text)
        cell.setContentDescription(R.id.moneta_column, quote.optString("description"))
        cell.setOnClickPendingIntent(R.id.moneta_column, open(context, quote.optString("url")))
        view.addView(R.id.moneta_columns, cell)
      }

      val updatedAt = data.optLong("updatedAt", 0)
      val label = data.optString("attributionLabel", WIDGET_ATTRIBUTION_LABEL)
      val credit = if (updatedAt > 0) {
        "$label, ${DateFormat.getTimeFormat(context).format(Date(updatedAt))}"
      } else {
        label
      }
      val stale = data.optBoolean("stale") || updatedAt > 0 && System.currentTimeMillis() - updatedAt > MAX_AGE_MS
      view.setTextViewText(R.id.moneta_attribution, credit)
      view.setContentDescription(R.id.moneta_attribution, if (stale) "$credit. Prices may be out of date" else credit)
      return view
    }

    private fun open(context: Context, url: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
