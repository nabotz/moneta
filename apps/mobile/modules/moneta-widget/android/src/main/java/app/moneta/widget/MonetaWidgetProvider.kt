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
import android.os.Build
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.SpannableString
import android.text.format.DateFormat
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Date

class MonetaWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    if (ids.isNotEmpty()) manager.updateAppWidget(ids, render(context))
  }

  /**
   * Every rendered layout defines moneta_header, moneta_caption, moneta_amount, moneta_subtitle,
   * moneta_title and moneta_action, plus moneta_market, moneta_columns and moneta_attribution for
   * the wide one. A RemoteViews action on a missing id crashes the host.
   */
  private enum class Layout(val resource: Int) {
    SQUARE(R.layout.moneta_widget_square),
    WIDE(R.layout.moneta_widget_wide),
    SHORT(R.layout.moneta_widget_short),
    NARROW_SHORT(R.layout.moneta_widget_short_narrow),
  }

  /** The text a layout shows. Blank fields stay hidden, so the spoken text is the visible text. */
  private class Content(
    val caption: String,
    val amount: String,
    val company: String,
    val status: String,
    val actionLabel: String,
    val actionUrl: String,
  )

  companion object {
    private const val STORE = "moneta_widget"
    private const val SNAPSHOT = "snapshot"
    private const val JAR = "moneta://jar"
    private const val WIDGET_ATTRIBUTION_LABEL = "Source: CoinGecko"
    private const val MAX_AGE_MS = 7_200_000L
    // Measured on the QA launcher: 4x2 is 382x273dp, so one cell is about 95dp by 136dp.
    // NARROW/SQUARE split 2-cell from 4-cell widths, ONE_ROW/SQUARE split 1-row from 2-row
    // heights, and only a 2-row height earns the quote row.
    private const val NARROW_WIDTH_DP = 110f
    private const val ONE_ROW_HEIGHT_DP = 70f
    private const val SQUARE_HEIGHT_DP = 140f
    private const val WIDE_WIDTH_DP = 250f
    private const val MARKET_HEIGHT_DP = 180f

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
      val encoded = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(SNAPSHOT, null)
      val data = encoded?.let { runCatching { JSONObject(it) }.getOrNull() }
      val square = renderLayout(context, Layout.SQUARE, data)
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return square

      // Android 12 maps the launcher slot to the largest layout that fits it.
      return RemoteViews(
        mapOf(
          SizeF(NARROW_WIDTH_DP, ONE_ROW_HEIGHT_DP) to renderLayout(context, Layout.NARROW_SHORT, data),
          SizeF(NARROW_WIDTH_DP, SQUARE_HEIGHT_DP) to square,
          SizeF(WIDE_WIDTH_DP, ONE_ROW_HEIGHT_DP) to renderLayout(context, Layout.SHORT, data),
          SizeF(WIDE_WIDTH_DP, MARKET_HEIGHT_DP) to renderLayout(context, Layout.WIDE, data),
        ),
      )
    }

    private fun content(context: Context, data: JSONObject?): Content {
      val openJar = context.getString(R.string.moneta_widget_open_action)
      if (data == null) {
        return Content("", "", "", context.getString(R.string.moneta_widget_empty), openJar, JAR)
      }
      val action = data.optJSONObject("action")
      val actionLabel = action?.optString("label").orEmpty().ifBlank { openJar }
      val actionUrl = action?.optString("url").orEmpty().ifBlank { JAR }
      val state = data.optString("state")
      val caption = data.optString("caption")
      val title = data.optString("title")
      val company = data.optString("subtitle")
      // "save" is the only state that shows an amount and a company; the rest is one line of status.
      val saving = state == "save" && title.isNotBlank() && company.isNotBlank()
      return Content(
        caption = if (saving) caption else "Weekly save",
        amount = if (saving) title else "",
        company = if (saving) company else "",
        status = if (saving) "" else title.ifBlank { context.getString(R.string.moneta_widget_empty) },
        actionLabel = actionLabel,
        actionUrl = actionUrl,
      )
    }

    private fun renderLayout(context: Context, layout: Layout, data: JSONObject?): RemoteViews {
      val resource = if (layout == Layout.WIDE && data?.optString("state") == "empty") R.layout.moneta_widget_setup else layout.resource
      val view = RemoteViews(context.packageName, resource)
      val wide = layout == Layout.WIDE
      val content = content(context, data)
      // The 4x1 row is one line: amount and company, or the single status line. No caption there.
      val state = data?.optString("state")
      val setup = state == "empty" && wide && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
      val closed = state == "done" || state == "stale" || state == "unavailable"
      val caption = if (layout == Layout.SHORT) "" else content.caption
      setText(view, R.id.moneta_caption, caption)
      val amount = SpannableString(content.amount)
      val decimal = content.amount.indexOf('.')
      if (decimal >= 0) {
        val muted = context.getColor(R.color.moneta_widget_secondary)
        amount.setSpan(ForegroundColorSpan(muted), decimal, amount.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      }
      setText(view, R.id.moneta_amount, amount)
      setText(view, R.id.moneta_subtitle, content.company)
      val status = if (setup) "Start a Jar" else content.status
      setText(view, R.id.moneta_title, status)
      if (setup) {
        setText(view, R.id.moneta_setup, "Choose companies and set a weekly amount.")
        view.setInt(R.id.moneta_action, "setBackgroundResource", android.R.color.transparent)
        view.setTextColor(R.id.moneta_action, context.getColor(R.color.moneta_widget_text))
      }
      view.setViewVisibility(R.id.moneta_action, if (closed) View.GONE else View.VISIBLE)

      // The spoken text is exactly the visible text, in reading order.
      val spoken = listOf(caption, content.amount, content.company, status, if (setup) "Choose companies and set a weekly amount." else "", content.actionLabel)
        .filter(String::isNotBlank)
        .joinToString(". ")
      view.setContentDescription(R.id.moneta_header, spoken)
      view.setOnClickPendingIntent(R.id.moneta_header, open(context, JAR))
      view.setTextViewText(R.id.moneta_action, if (setup) "Set up my Jar" else content.actionLabel)
      view.setContentDescription(R.id.moneta_action, if (setup) "Set up my Jar" else content.actionLabel)
      view.setOnClickPendingIntent(R.id.moneta_action, open(context, content.actionUrl))

      if (wide) renderMarket(context, view, if (setup) null else data)
      return view
    }

    private fun setText(view: RemoteViews, id: Int, text: CharSequence) {
      view.setViewVisibility(id, if (text.isBlank()) View.GONE else View.VISIBLE)
      view.setTextViewText(id, text)
    }

    private fun renderMarket(context: Context, view: RemoteViews, data: JSONObject?) {
      val columns = data?.optJSONArray("columns")
      val quotes = (0 until minOf(columns?.length() ?: 0, 3)).mapNotNull { columns?.optJSONObject(it) }
      view.setViewVisibility(R.id.moneta_market, if (quotes.isEmpty()) View.GONE else View.VISIBLE)
      view.removeAllViews(R.id.moneta_columns)
      val updatedAt = data?.optLong("updatedAt", 0) ?: 0
      val label = data?.optString("attributionLabel", WIDGET_ATTRIBUTION_LABEL) ?: WIDGET_ATTRIBUTION_LABEL
      val credit = if (updatedAt > 0) {
        "$label, ${DateFormat.getTimeFormat(context).format(Date(updatedAt))}"
      } else {
        label
      }
      val stale = data?.optBoolean("stale") == true ||
        updatedAt > 0 && System.currentTimeMillis() - updatedAt > MAX_AGE_MS
      val staleMessage = context.getString(R.string.moneta_widget_stale)
      view.setTextViewText(R.id.moneta_attribution, if (stale) "$credit. $staleMessage" else credit)
      view.setContentDescription(R.id.moneta_attribution, if (stale) "$credit. $staleMessage" else credit)
      for ((index, quote) in quotes.withIndex()) {
        val changeColor = when (quote.optInt("direction")) {
          1 -> Color.rgb(61, 214, 140)
          -1 -> Color.rgb(255, 107, 107)
          else -> context.getColor(R.color.moneta_widget_text)
        }
        val flags = Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
        val priceColor = ForegroundColorSpan(context.getColor(R.color.moneta_widget_text))
        val text = SpannableStringBuilder()
          .append(quote.optString("symbol"), StyleSpan(Typeface.BOLD), flags)
          .append(" ")
          .append(quote.optString("price"), priceColor, flags)
          .append(" ")
          .append(quote.optString("change"), ForegroundColorSpan(changeColor), flags)
        val cell = RemoteViews(context.packageName, R.layout.moneta_widget_column)
        if (index > 0 && index == quotes.lastIndex) {
          cell.setInt(R.id.moneta_column, "setGravity", android.view.Gravity.END or android.view.Gravity.CENTER_VERTICAL)
        }
        cell.setTextViewText(R.id.moneta_column, text)
        cell.setContentDescription(R.id.moneta_column, quote.optString("description"))
        cell.setOnClickPendingIntent(R.id.moneta_column, open(context, quote.optString("url")))
        view.addView(R.id.moneta_columns, cell)
      }
    }

    private fun open(context: Context, url: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
