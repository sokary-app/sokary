package app.masrofy;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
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
    private static final int SAVE = 1, OPEN = 2;
    private static final int MAX_FILE = 20 << 20;
    private WebView web;
    private Store store;
    private SoundPool sounds;
    private int coin;
    private boolean ready, wantsBubble;
    private long openedAt;
    private String insets = "", pendingFile;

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
        setContentView(web);
        edgeToEdge();
        web.loadUrl("file:///android_asset/index.html" + (quick() ? "?q" : ""));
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
        if (quick()) js("openQuick()");
    }

    @Override protected void onStart() { super.onStart(); BubbleService.cover(this, 1); }

    @Override protected void onStop() {
        super.onStop();
        BubbleService.cover(this, -1);
        if (quick() && !isChangingConfigurations()) finish();
    }

    @Override protected void onResume() {
        super.onResume();
        if (wantsBubble && Settings.canDrawOverlays(this)) {
            wantsBubble = false;
            bubbleOn();
        }
        BubbleService.sync(this);
        js("refresh()");
    }

    /** The notice that keeps the purse alive is optional to show, so a refusal changes nothing. */
    private void bubbleOn() {
        store.setting("bubble", "1");
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 0);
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
        Uri uri = data == null ? null : data.getData();
        String out = pendingFile;
        if (code == SAVE) pendingFile = null;
        if (result != RESULT_OK || uri == null) return;
        new Thread(() -> {
            String call;
            try {
                if (code == SAVE) {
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
                return store.all().put("overlay", Settings.canDrawOverlays(MainActivity.this)).put("dark", dark)
                        .put("version", getPackageManager().getPackageInfo(getPackageName(), 0).versionName).toString();
            } catch (JSONException | PackageManager.NameNotFoundException e) {
                return "{}";
            }
        }

        @JavascriptInterface public void put(String key, String value) {
            store.setting(key, value);
            BubbleService.sync(MainActivity.this);
        }

        @JavascriptInterface public boolean save(String json) {
            try {
                boolean ok = store.save(new JSONObject(json));
                BubbleService.changed(MainActivity.this);
                return ok;
            } catch (JSONException e) {
                return false;
            }
        }

        @JavascriptInterface public void remove(String id) { store.delete(id); BubbleService.sync(MainActivity.this); }

        @JavascriptInterface public boolean budget(String month, double amount) {
            boolean ok = store.budget(month, Math.round(amount));
            BubbleService.sync(MainActivity.this);
            return ok;
        }

        @JavascriptInterface public void bubble(boolean on) {
            runOnUiThread(() -> {
                if (!on) { wantsBubble = false; store.setting("bubble", "0"); BubbleService.sync(MainActivity.this); js("refresh()"); return; }
                if (Settings.canDrawOverlays(MainActivity.this)) { bubbleOn(); BubbleService.sync(MainActivity.this); js("refresh()"); return; }
                wantsBubble = true;
                open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            });
        }

        @JavascriptInterface public void appSettings() {
            runOnUiThread(() -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface public void coin() { if (store.on("sound", true)) sounds.play(coin, .7f, .7f, 1, 0, 1); }

        @JavascriptInterface public void tick() {
            runOnUiThread(() -> web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY));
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
