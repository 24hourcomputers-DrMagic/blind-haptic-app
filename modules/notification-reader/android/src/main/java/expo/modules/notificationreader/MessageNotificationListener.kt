package expo.modules.notificationreader

import android.app.Notification
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.speech.tts.TextToSpeech
import java.util.Locale

/**
 * Reads incoming phone-message notifications aloud when the user has
 * granted Notification access and in-app consent. Default filter is known
 * SMS / messaging packages plus CATEGORY_MESSAGE from those packages.
 */
class MessageNotificationListener : NotificationListenerService(), TextToSpeech.OnInitListener {
  private var tts: TextToSpeech? = null
  private var ttsReady = false

  override fun onCreate() {
    super.onCreate()
    tts = TextToSpeech(this, this)
  }

  override fun onInit(status: Int) {
    ttsReady = status == TextToSpeech.SUCCESS
    if (ttsReady) {
      tts?.language = Locale.getDefault()
    }
  }

  override fun onDestroy() {
    tts?.shutdown()
    tts = null
    ttsReady = false
    super.onDestroy()
  }

  override fun onNotificationPosted(sbn: StatusBarNotification) {
    val consent = NotificationReaderModule.prefs(this)
      .getBoolean(NotificationReaderModule.CONSENT_KEY, false)
    if (!consent) {
      return
    }
    if (!isPhoneMessage(sbn)) {
      return
    }
    val extras: Bundle = sbn.notification.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val body = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
    if (title.isBlank() && body.isBlank()) {
      return
    }
    val spoken = buildString {
      append("New message")
      if (title.isNotBlank()) {
        append(" from ")
        append(title)
      }
      if (body.isNotBlank()) {
        append(". ")
        append(body)
      }
    }
    if (ttsReady) {
      tts?.speak(spoken, TextToSpeech.QUEUE_ADD, null, sbn.key)
    }
    NotificationReaderModule.holder?.emitMessage(
      sbn.packageName,
      title,
      body,
      sbn.postTime
    )
  }

  private fun isPhoneMessage(sbn: StatusBarNotification): Boolean {
    // Conservative default: only known SMS / phone-messaging packages.
    // Chat apps that use CATEGORY_MESSAGE are not included automatically.
    return SMS_PACKAGES.contains(sbn.packageName)
  }

  companion object {
    val SMS_PACKAGES = setOf(
      "com.google.android.apps.messaging",
      "com.android.mms",
      "com.android.messaging",
      "com.samsung.android.messaging",
      "com.sonyericsson.conversations",
      "com.motorola.messaging",
      "com.huawei.message",
      "com.xiaomi.mms"
    )
  }
}
