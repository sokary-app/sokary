<div dir="rtl">

# Masrofy

تطبيق أندرويد لمصروف البيت: مبلغ شهري ثابت، تسجيل سريع لكل حاجة بتتشتري، زر عائم بيسأل عن المشتريات كل 3 ساعات مع فتح الموبايل، وإحصائيات الفلوس راحت فين. بيشتغل من غير إنترنت، وبياناته على الموبايل بس.

</div>

## Layout

- `app/src/main/assets` – the interface (`app.js`, `app.css`). `house.js` draws the house and its sky; `Bag.java` draws the bag on the floating button. `art.js` is generated.
- `app/src/main/java` – storage (`Store`), the floating button (`BubbleService`) and the WebView shell.
- `tools/art.py` – packs the icons, draws the launcher icon, and makes the coin sound.
- `assets/fonts/say.ttf` – Readex Pro Medium, only the letters of the floating button's question. A new wording needs a new cut.
- `tools/preview.js` – checks the interface in Chromium and saves screenshots.

## Build

Android SDK 35, JDK 17+, Gradle 8.9+:

    gradle assembleRelease

Release signing reads `keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`). It and the key are ignored by git. Keep them safe: an update signed with another key will not install over the app.

Font: Readex Pro (OFL). Icons: Lucide (ISC).
