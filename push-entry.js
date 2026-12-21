import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

const button = document.querySelector('#push-enable');
const status = document.querySelector('#push-status');
let listenersReady = false;
let registering = false;

function showStatus(message, state = '') {
  if (!status) return;
  status.textContent = message;
  status.dataset.state = state;
}

async function installListeners() {
  if (listenersReady) return;
  listenersReady = true;
  await PushNotifications.addListener('registration', () => {
    showStatus('Benachrichtigungen sind auf diesem Gerät aktiviert. Der Versanddienst wird noch eingerichtet.', 'success');
    if (button) button.textContent = 'Aktiviert';
  });
  await PushNotifications.addListener('registrationError', error => {
    console.error('Push-Registrierung fehlgeschlagen', error);
    showStatus('Die Registrierung ist fehlgeschlagen. Bitte später erneut versuchen.', 'error');
  });
  await PushNotifications.addListener('pushNotificationReceived', notification => {
    // Im Vordergrund zeigt die App die Nachricht über das Betriebssystem/Plugin.
    window.dispatchEvent(new CustomEvent('school-push-received', { detail: notification }));
  });
  await PushNotifications.addListener('pushNotificationActionPerformed', action => {
    const data = action.notification?.data || {};
    const section = typeof data.section === 'string' ? data.section : '';
    const allowed = new Set(['home', 'infos', 'calendar', 'more']);
    if (allowed.has(section)) {
      const target = document.querySelector(section === 'home' ? 'nav a[aria-label="Startseite"]' : 'nav a[href="#' + section + '"]');
      target?.click();
    }
  });
}

async function refreshPermissionState() {
  if (!button || !status) return;
  if (!Capacitor.isNativePlatform()) {
    button.disabled = true;
    button.textContent = 'Nur in der Store-App verfügbar';
    showStatus('Push-Benachrichtigungen funktionieren in der installierten iOS- oder Android-App.', 'info');
    return;
  }
  try {
    const permission = await PushNotifications.checkPermissions();
    if (permission.receive === 'granted') {
      await installListeners();
      button.textContent = 'Aktiviert';
      showStatus('Berechtigung erteilt. Falls noch keine Nachrichten eintreffen: Der Versanddienst wird noch eingerichtet.', 'success');
    } else if (permission.receive === 'denied') {
      button.textContent = 'In Geräteeinstellungen erlauben';
      showStatus('Benachrichtigungen sind in den Geräteeinstellungen derzeit nicht erlaubt.', 'warning');
    } else {
      button.textContent = 'Benachrichtigungen aktivieren';
      showStatus('Du entscheidest, ob die Schule dir Push-Nachrichten senden darf.');
    }
  } catch (error) {
    console.error('Push-Berechtigung konnte nicht geprüft werden', error);
    showStatus('Der Push-Dienst ist noch nicht vollständig konfiguriert.', 'warning');
  }
}

button?.addEventListener('click', async () => {
  if (!Capacitor.isNativePlatform() || registering) return;
  registering = true;
  button.disabled = true;
  try {
    await installListeners();
    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      showStatus('Keine Berechtigung erteilt. Du kannst sie später in den Geräteeinstellungen ändern.', 'warning');
      return;
    }
    showStatus('Gerät wird für Push-Benachrichtigungen registriert …');
    await PushNotifications.register();
  } catch (error) {
    console.error('Push-Aktivierung fehlgeschlagen', error);
    showStatus('Push konnte nicht aktiviert werden. Bitte später erneut versuchen.', 'error');
  } finally {
    registering = false;
    button.disabled = false;
  }
});

refreshPermissionState();
