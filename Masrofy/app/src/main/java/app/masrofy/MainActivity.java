package app.masrofy;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int SAVE = 1, OPEN = 2, AUTO = 3, UNLOCK = 4, ASK_NOTES = 1;
    /** Away for less than this, the lock is not asked again. */
    private static final long GRACE_MS = 30_000;
    /** Shared by the screens of one run, so turning the phone does not lock. */
    private static boolean open;
    private static long leftAt;
    private static final int MAX_FILE = 20 << 20;
    private WebView web;
    private Store store;
    private SoundPool sounds;
    private int coin;
    private boolean ready, wantsBubble;
    private long openedAt;
    private String insets = "", pendingFile;
    private View cover;
    private boolean asking, fresh;
    private Runnable onUnlock;

    protected boolean quick() { return false; }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        store = Store.get(this);
        openedAt = android.os.SystemClock.elapsedRealtime();
        if (b != null) { wantsBubble = b.getBoolean("wants"); pendingFile = b.getString("file"); }
        sounds = new SoundPool.Builder().setMaxStreams(2).setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build()).build();
        coin = sounds.load(this, R.raw.coin, 1);

        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.getSettings().setJavaScriptEnabled(true);
        // Follow the phone's text size, but stop before the layout breaks.
        web.getSettings().setTextZoom(zoom(getResources().getConfiguration()));
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            /** The phone can kill the page to free memory. All is saved, so open again, unless it died right away. */
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                ready = false;
                if (quick() || android.os.SystemClock.elapsedRealtime() - openedAt < 5000) finish(); else recreate();
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) { ready = true; pushInsets(); }
        });
        android.widget.FrameLayout all = new android.widget.FrameLayout(this);
        all.addView(web, -1, -1);
        if (!quick()) all.addView(cover = cover(), -1, -1);
        setContentView(all);
        edgeToEdge();
        String bill = bill(getIntent());
        web.loadUrl("file:///android_asset/index.html" + (quick() ? "?q" + (bill.isEmpty() ? "" : "&b=" + bill) : ""));
        if (!quick()) Daily.plan(this);
    }

    private static String bill(Intent i) {
        String b = i.getStringExtra("bill");
        return b != null && b.matches("[a-z0-9]{4,40}") ? b : "";
    }

    /** What stands over the page while it is locked. A tap asks again. */
    private View cover() {
        android.widget.LinearLayout box = new android.widget.LinearLayout(this);
        box.setOrientation(android.widget.LinearLayout.VERTICAL);
        box.setGravity(android.view.Gravity.CENTER);
        box.setBackgroundColor(getColor(R.color.sky));
        android.widget.ImageView bag = new android.widget.ImageView(this);
        bag.setImageDrawable(new Bag(0));
        int d = Math.round(getResources().getDisplayMetrics().density);
        box.addView(bag, 132 * d, 132 * d);
        android.widget.TextView t = new android.widget.TextView(this);
        t.setText("Masrofy مقفول\nدوسة وتفتح");
        t.setGravity(android.view.Gravity.CENTER);
        t.setTextColor(0xFF3B1420);
        t.setTextSize(15);
        t.setPadding(0, 18 * d, 0, 0);
        box.addView(t);
        box.setOnClickListener(v -> { if (!asking) unlock(); });
        box.setVisibility(View.GONE);
        return box;
    }

    private boolean shut() { return !quick() && !open && store.on("lock", false) && getSystemService(KeyguardManager.class).isDeviceSecure(); }

    private void lockView() {
        if (cover == null) return;
        boolean shut = shut();
        cover.setVisibility(shut ? View.VISIBLE : View.GONE);
        web.setVisibility(shut ? View.INVISIBLE : View.VISIBLE);
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!store.on("lock", false));
    }

    private void unlock() { ask(() -> { open = true; lockView(); js("refresh()"); }); }

    /** The finger, the face or the phone's own code. */
    @SuppressWarnings("deprecation")
    private void ask(Runnable yes) {
        asking = true;
        onUnlock = yes;
        if (Build.VERSION.SDK_INT < 30) {
            startActivityForResult(getSystemService(KeyguardManager.class).createConfirmDeviceCredentialIntent("Masrofy", null), UNLOCK);
            return;
        }
        new BiometricPrompt.Builder(this).setTitle("Masrofy")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL).build()
                .authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { answered(true); }
                    @Override public void onAuthenticationError(int code, CharSequence why) { answered(false); }
                });
    }

    private void answered(boolean yes) {
        asking = false;
        Runnable then = onUnlock;
        onUnlock = null;
        if (yes && then != null) then.run(); else js("refresh()");
    }

    private static int zoom(Configuration c) { return Math.round(100 * Math.max(.9f, Math.min(1.2f, c.fontScale))); }

    @SuppressWarnings("deprecation")
    private void edgeToEdge() {
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 28) {
            android.view.WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        web.setOnApplyWindowInsetsListener((v, w) -> {
            int l, t, r, bottom, ime;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets bars = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                l = bars.left; t = bars.top; r = bars.right; bottom = bars.bottom;
                ime = w.getInsets(WindowInsets.Type.ime()).bottom;
            } else {
                l = w.getSystemWindowInsetLeft(); t = w.getSystemWindowInsetTop(); r = w.getSystemWindowInsetRight();
                bottom = w.getStableInsetBottom();
                ime = w.getSystemWindowInsetBottom() > bottom ? w.getSystemWindowInsetBottom() : 0;
            }
            float d = getResources().getDisplayMetrics().density;
            insets = String.format(Locale.US, "%.1f,%.1f,%.1f,%.1f,%.1f", t / d, r / d, bottom / d, l / d, ime / d);
            pushInsets();
            return w;
        });
    }

    private void pushInsets() { if (!insets.isEmpty()) js("setInsets(" + insets + ")"); }

    private void js(String code) { if (ready) web.evaluateJavascript(code, null); }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (quick()) js("openQuick('" + bill(i) + "')");
    }

    @Override protected void onStart() {
        super.onStart();
        BubbleService.cover(this, 1);
        if (quick()) return;
        if (open && !asking && android.os.SystemClock.elapsedRealtime() - leftAt > GRACE_MS) open = false;
        fresh = !asking;
        lockView();
    }

    @Override protected void onStop() {
        super.onStop();
        BubbleService.cover(this, -1);
        if (!quick()) leftAt = android.os.SystemClock.elapsedRealtime();
        if (quick() && !isChangingConfigurations()) finish();
    }

    @Override protected void onResume() {
        super.onResume();
        if (fresh && shut()) unlock();
        fresh = false;
        if (wantsBubble && Settings.canDrawOverlays(this)) {
            wantsBubble = false;
            bubbleOn();
        }
        BubbleService.sync(this);
        js("refresh()");
    }

    /** The notice that keeps the bag alive is optional to show, so a refusal changes nothing. */
    private void bubbleOn() {
        store.put("eyes", "1");
        askNotes();
    }

    private boolean notes() { return getSystemService(NotificationManager.class).areNotificationsEnabled(); }

    private void askNotes() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_NOTES);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        js("refresh()");
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putBoolean("wants", wantsBubble);
        // A large export would overflow the state bundle, so it is simply asked for again.
        if (pendingFile != null && pendingFile.length() < 100_000) b.putString("file", pendingFile);
    }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        web.getSettings().setTextZoom(zoom(c));
        js("refresh()");
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (!ready) { super.onBackPressed(); return; }
        web.evaluateJavascript("goBack()", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override protected void onDestroy() {
        ready = false;
        sounds.release();
        ((android.view.ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == UNLOCK) { answered(result == RESULT_OK); return; }
        Uri uri = data == null ? null : data.getData();
        String out = pendingFile;
        if (code == SAVE) pendingFile = null;
        if (result != RESULT_OK || uri == null) return;
        if (code == AUTO) {
            // Kept for good, so the daily file can be written with the app closed.
            try { getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); }
            catch (SecurityException e) { js("autoDone(false)"); return; }
            store.put("auto", uri);
            store.put("autobad", "0");
        }
        new Thread(() -> {
            String call;
            try {
                if (code == AUTO) {
                    boolean ok = Daily.backup(this);
                    if (!ok) store.put("auto", "");
                    call = "autoDone(" + ok + ")";
                } else if (code == SAVE) {
                    if (out == null) throw new java.io.IOException("nothing to write");
                    try (OutputStream o = getContentResolver().openOutputStream(uri, "wt")) {
                        o.write(out.getBytes(StandardCharsets.UTF_8));
                    }
                    call = "fileSaved(true)";
                } else {
                    ByteArrayOutputStream all = new ByteArrayOutputStream();
                    try (InputStream in = getContentResolver().openInputStream(uri)) {
                        byte[] buf = new byte[16384];
                        for (int n; (n = in.read(buf)) > 0 && all.size() < MAX_FILE; ) all.write(buf, 0, n);
                    }
                    int n = store.restore(new JSONObject(all.toString("UTF-8")));
                    BubbleService.sync(this);
                    call = "restored(" + n + ")";
                }
            } catch (Exception e) {
                call = code == SAVE ? "fileSaved(false)" : "restored(-1)";
            }
            String c = call;
            runOnUiThread(() -> js(c));
        }).start();
    }

    /** What the page may ask for. Called off the main thread. */
    private final class Bridge {
        @JavascriptInterface public String all() {
            try {
                boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
                return store.all().put("overlay", Settings.canDrawOverlays(MainActivity.this)).put("dark", dark).put("notes", notes())
                        .put("version", getPackageManager().getPackageInfo(getPackageName(), 0).versionName).toString();
            } catch (JSONException | PackageManager.NameNotFoundException e) {
                return "{}";
            }
        }

        @JavascriptInterface public void put(String key, String value) {
            store.put(key, value);
            BubbleService.sync(MainActivity.this);
        }

        @JavascriptInterface public boolean save(String json) {
            try {
                boolean ok = store.save(new JSONObject(json));
                BubbleService.sync(MainActivity.this);
                return ok;
            } catch (JSONException e) {
                return false;
            }
        }

        @JavascriptInterface public void remove(String id) { store.delete(id); BubbleService.sync(MainActivity.this); }

        @JavascriptInterface public boolean thing(String json) {
            try {
                boolean ok = store.thing(new JSONObject(json));
                BubbleService.sync(MainActivity.this);
                return ok;
            } catch (JSONException e) {
                return false;
            }
        }

        @JavascriptInterface public void unthing(String id) { store.unthing(id); BubbleService.sync(MainActivity.this); }

        /** A warning about the money. Which one, and when, is up to the page. */
        @JavascriptInterface public void notice(String title, String text) { Daily.notice(getApplicationContext(), 2, title, text, null); }

        /** Notices refused for good can only be allowed on the phone's own page. */
        @JavascriptInterface public void askNotes() {
            runOnUiThread(() -> {
                if (notes()) return;
                if (Build.VERSION.SDK_INT >= 33 && (!store.on("asknotes", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                    store.put("asknotes", "1");
                    MainActivity.this.askNotes();
                } else open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
            });
        }

        @JavascriptInterface public void paid(String bill) { getSystemService(NotificationManager.class).cancel(bill.hashCode()); }

        /** Turning the lock on or off needs the finger or the code too. */
        @JavascriptInterface public void lock(boolean on) {
            runOnUiThread(() -> {
                if (asking) return;
                if (!getSystemService(KeyguardManager.class).isDeviceSecure()) {
                    store.put("lock", "0");
                    js("refresh();" + (on ? "toast('الموبايل نفسه محتاج قفل الأول')" : ""));
                    return;
                }
                ask(() -> {
                    open = true;
                    store.put("lock", on ? "1" : "0");
                    lockView();
                    BubbleService.sync(MainActivity.this);
                    js("refresh()");
                });
            });
        }

        /** Where the daily file goes: any folder, or a cloud app that offers itself in the phone's file picker. */
        @JavascriptInterface public void autoFile() {
            runOnUiThread(() -> launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE, "Masrofy-daily.json"), AUTO));
        }

        @JavascriptInterface public void widget() {
            runOnUiThread(() -> {
                android.appwidget.AppWidgetManager m = getSystemService(android.appwidget.AppWidgetManager.class);
                if (m == null || !m.isRequestPinAppWidgetSupported() || !m.requestPinAppWidget(new android.content.ComponentName(MainActivity.this, HomeWidget.class), null, null))
                    js("toast('ضيفه من شاشة الموبايل: دوسة طويلة، وبعدها Widgets')");
            });
        }

        @JavascriptInterface public boolean budget(String month, double amount) {
            boolean ok = store.budget(month, Math.round(amount));
            BubbleService.sync(MainActivity.this);
            return ok;
        }

        @JavascriptInterface public void bubble(boolean on) {
            runOnUiThread(() -> {
                if (!on) { wantsBubble = false; store.put("eyes", "0"); BubbleService.sync(MainActivity.this); js("refresh()"); return; }
                if (Settings.canDrawOverlays(MainActivity.this)) { bubbleOn(); BubbleService.sync(MainActivity.this); js("refresh()"); return; }
                wantsBubble = true;
                open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            });
        }

        @JavascriptInterface public void appSettings() {
            runOnUiThread(() -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface public void coin() { if (store.on("sound", true)) sounds.play(coin, .7f, .7f, 1, 0, 1); }

        @JavascriptInterface public void feel(String kind) {
            runOnUiThread(() -> Feel.play(web, kind));
        }

        /** Focus set by the page alone does not raise the keyboard. */
        @JavascriptInterface public void keyboard() {
            runOnUiThread(() -> {
                web.requestFocus();
                getSystemService(android.view.inputmethod.InputMethodManager.class).showSoftInput(web, 0);
            });
        }

        @JavascriptInterface public void close() { runOnUiThread(MainActivity.this::finish); }

        @JavascriptInterface public void openApp() {
            runOnUiThread(() -> {
                startActivity(new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                finish();
            });
        }

        @JavascriptInterface public void saveFile(String name, String type, String text) {
            runOnUiThread(() -> {
                pendingFile = text;
                launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }

        @JavascriptInterface public void openFile() {
            // Some file managers do not know .json, so every type is offered and the content is checked instead.
            runOnUiThread(() -> launch(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN));
        }

        /** Dark or light system-bar icons, to suit the page under them. */
        @SuppressWarnings("deprecation")
        @JavascriptInterface public void bars(boolean darkTop, boolean darkBottom) {
            runOnUiThread(() -> {
                View v = getWindow().getDecorView();
                if (Build.VERSION.SDK_INT >= 30) {
                    int top = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, bottom = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    v.getWindowInsetsController().setSystemBarsAppearance((darkTop ? top : 0) | (darkBottom ? bottom : 0), top | bottom);
                } else {
                    int f = v.getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                    v.setSystemUiVisibility(f | (darkTop ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0) | (darkBottom ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
                }
            });
        }
    }

    private void open(Intent i) {
        try { startActivity(i); } catch (android.content.ActivityNotFoundException e) { js("toast('الموبايل مش لاقي الصفحة دي')"); }
    }

    private void launch(Intent i, int code) {
        try { startActivityForResult(i, code); } catch (android.content.ActivityNotFoundException e) { js("toast('مفيش مدير ملفات على الموبايل')"); }
    }
}
