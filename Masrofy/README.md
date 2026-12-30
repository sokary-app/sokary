<div dir="rtl">

# Masrofy

تطبيق أندرويد لمصروف البيت: مبلغ شهري ثابت، تسجيل سريع لكل حاجة بتتشتري، زر عائم بيفكّر بآخر حاجة، وإحصائيات الفلوس راحت فين. بيشتغل من غير إنترنت، وبياناته على الموبايل بس.

</div>

## Layout

- `app/src/main/assets` – the interface (`app.js`, `app.css`). `art.js` is generated.
- `app/src/main/java` – storage (`Store`), the floating button (`BubbleService`) and the WebView shell.
- `tools/art.py` – draws the character, icons and launcher icon, and makes the coin sound.
- `tools/preview.js` – checks the interface in Chromium and saves screenshots.

## Build

Android SDK 35, JDK 17+, Gradle 8.9+:

    gradle assembleRelease

Release signing reads `keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`). It and the key are ignored by git. Keep them safe: an update signed with another key will not install over the app.

Font: Baloo Bhaijaan 2 (OFL). Icons: Lucide (ISC).
