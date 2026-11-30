package expo.modules.notificationreader

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NotificationReader")
    Events("onMessage")

    OnCreate {
      holder = this@NotificationReaderModule
    }

    OnDestroy {
      if (holder === this@NotificationReaderModule) {
        holder = null
      }
    }

    Function("isSupported") {
      true
    }

    AsyncFunction("hasListenerAccess") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      hasAccess(context)
    }

    AsyncFunction("openListenerSettings") {
      val context = appContext.reactContext ?: return@AsyncFunction
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    AsyncFunction("setConsent") { granted: Boolean ->
      val context = appContext.reactContext ?: return@AsyncFunction
      prefs(context).edit().putBoolean(CONSENT_KEY, granted).apply()
    }

    AsyncFunction("getConsent") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      prefs(context).getBoolean(CONSENT_KEY, false)
    }
  }

  fun emitMessage(packageName: String, title: String, body: String, receivedAt: Long) {
    sendEvent(
      "onMessage",
      mapOf(
        "packageName" to packageName,
        "title" to title,
        "body" to body,
        "receivedAt" to receivedAt
      )
    )
  }

  companion object {
    const val PREFS = "haptic_letters_notification_reader"
    const val CONSENT_KEY = "consent"
    var holder: NotificationReaderModule? = null

    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun hasAccess(context: Context): Boolean {
      val enabled = Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners"
      ) ?: return false
      val name = ComponentName(context, MessageNotificationListener::class.java)
      return enabled.contains(name.flattenToString()) || enabled.contains(name.flattenToShortString())
    }
  }
}
