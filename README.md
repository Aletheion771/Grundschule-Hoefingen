# Grundschule Höfingen – Store-App

Die bestehende Web-App wird schrittweise als iOS- und Android-App mit Capacitor bereitgestellt. Die Store-App verwendet weiterhin die vorhandenen Web-Inhalte und die WordPress-Anbindung.

## Technische Basis

- Capacitor 7
- Gemeinsame Web-Codebasis für iOS und Android
- Native Projekte werden lokal erzeugt und anschließend mit Capacitor synchronisiert
- Push-Benachrichtigungen werden in einem separaten Schritt integriert

## Voraussetzungen

- Node.js 20 oder neuer
- Für Android: Android Studio und Android SDK
- Für iOS: macOS mit Xcode
- Apple Developer Program für die Veröffentlichung im App Store
- Google Play Console Entwicklerkonto für die Veröffentlichung im Play Store

## Lokale Einrichtung

```bash
npm install
npm run build
npx cap add android
npx cap add ios
npm run cap:sync
```

Danach können die nativen Projekte geöffnet werden:

```bash
npx cap open android
npx cap open ios
```

iOS-Builds und App-Store-Uploads benötigen macOS und Xcode. Android-Builds benötigen Android Studio bzw. das Android SDK.

## App-Kennung

In `capacitor.config.ts` ist derzeit `de.grundschulehoefingen.app` als vorläufige App-ID eingetragen. Vor dem ersten Store-Release muss sie mit dem endgültigen Herausgeberkonto und den Store-Einträgen abgestimmt werden. Eine spätere Änderung der App-ID kann bestehende Installationen nicht nahtlos übernehmen.

## Push-Benachrichtigungen

Firebase Cloud Messaging kann den Transport von Push-Nachrichten kostenlos bereitstellen. Für den sicheren Versand wird zusätzlich ein vertrauenswürdiger Server benötigt. Private Firebase-Service-Account-Schlüssel dürfen niemals in die App oder in dieses Repository eingecheckt werden. Die konkrete Versandlösung wird vor der Implementierung festgelegt.

## Web-App vorbereiten

`npm run build` kopiert die vorhandenen statischen App-Dateien nach `www/`. Capacitor verwendet diesen Ordner als Web-Inhalt der nativen Apps.
