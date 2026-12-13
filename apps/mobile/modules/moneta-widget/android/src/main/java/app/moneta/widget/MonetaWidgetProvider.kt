package app.moneta.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.text.format.DateFormat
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
    private const val MAX_AGE_MS = 7_200_000L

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
      // Launcher can reapply the new RemoteViews to its existing inflated layout.
      view.setViewVisibility(R.id.moneta_caption, View.GONE)
      view.setViewVisibility(R.id.moneta_action, View.GONE)
      view.setViewVisibility(R.id.moneta_columns, View.GONE)
      view.setViewVisibility(R.id.moneta_footer, View.GONE)
      view.removeAllViews(R.id.moneta_columns)
      view.setTextViewText(R.id.moneta_title, context.getString(R.string.moneta_widget_open))
      view.setOnClickPendingIntent(R.id.moneta_header, open(context, JAR))
      view.setContentDescription(R.id.moneta_header, "Open Moneta to load prices. Open Jar")
      if (data == null) return view

      view.setTextViewText(R.id.moneta_caption, data.optString("caption"))
      view.setTextViewText(R.id.moneta_title, data.optString("title"))
      view.setViewVisibility(R.id.moneta_caption, View.VISIBLE)
      view.setContentDescription(R.id.moneta_header, data.optString("description"))
      data.optJSONObject("action")?.let { action ->
        view.setViewVisibility(R.id.moneta_action, View.VISIBLE)
        view.setTextViewText(R.id.moneta_action_label, action.optString("label"))
        view.setContentDescription(R.id.moneta_action, action.optString("description"))
        view.setOnClickPendingIntent(R.id.moneta_action, open(context, action.optString("url")))
      }

      val columns = data.optJSONArray("columns")
      val count = minOf(columns?.length() ?: 0, 3)
      if (count > 0) {
        view.setViewVisibility(R.id.moneta_columns, View.VISIBLE)
        repeat(3) { index ->
          if (index > 0) view.addView(R.id.moneta_columns, RemoteViews(context.packageName, R.layout.moneta_widget_gap))
          val cell = RemoteViews(context.packageName, R.layout.moneta_widget_column)
          val quote = columns?.optJSONObject(index)
          if (quote == null) {
            cell.setViewVisibility(R.id.moneta_column, View.INVISIBLE)
          } else {
            cell.setTextViewText(R.id.moneta_symbol, quote.optString("symbol"))
            cell.setTextViewText(R.id.moneta_change, quote.optString("change"))
            cell.setTextViewText(R.id.moneta_price, quote.optString("price"))
            cell.setTextColor(R.id.moneta_change, when (quote.optInt("direction")) {
              1 -> Color.rgb(61, 214, 140)
              -1 -> Color.rgb(255, 107, 107)
              else -> Color.rgb(244, 244, 245)
            })
            cell.setContentDescription(R.id.moneta_column, quote.optString("description"))
            cell.setOnClickPendingIntent(R.id.moneta_column, open(context, quote.optString("url")))
          }
          view.addView(R.id.moneta_columns, cell)
        }
      }

      val updatedAt = data.optLong("updatedAt", 0)
      if (updatedAt > 0) {
        val time = DateFormat.getTimeFormat(context).format(Date(updatedAt))
        val stale = data.optBoolean("stale") || System.currentTimeMillis() - updatedAt > MAX_AGE_MS
        view.setViewVisibility(R.id.moneta_footer, View.VISIBLE)
        view.setTextViewText(R.id.moneta_attribution, data.optString("attribution", "Powered by CoinGecko API"))
        view.setTextViewText(R.id.moneta_updated, if (stale) "Prices from $time" else time)
      }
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
