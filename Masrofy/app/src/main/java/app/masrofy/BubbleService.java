package app.masrofy;

import android.animation.ValueAnimator;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.view.animation.OvershootInterpolator;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** The floating bag. When the phone is unlocked, but at most every three hours, it asks what was bought; a tap records it. */
public final class BubbleService extends Service {
    private static final String CHANNEL = "bubble";
    private static final long SPEAK_MS = 6000, EVERY_MS = 3 * 60 * 60_000L;
    private static BubbleService live;
    /** How many of our own screens are open. The bag steps aside for them. */
    private static int covered;

    private final Handler main = new Handler(Looper.getMainLooper());
    private Store store;
    private WindowManager wm;
    private ImageView ball, bin;
    /** The question with a bigger bag beside it, over the button. Null while there is nothing to say. */
    private LinearLayout says;
    private Typeface face;
    private WindowManager.LayoutParams ballAt, binAt;
    private ValueAnimator slide, blink;
    private boolean rightSide;
    /** Dropped on the X: gone until the phone is locked and opened again. Only the settings turn the button off for good. */
    private boolean away;
    private float left = 1;
    private final Runnable speak = this::speak, fade = this::fade;

    private final BroadcastReceiver wake = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            main.removeCallbacks(speak);
            Daily.run(c);
            if (Intent.ACTION_SCREEN_OFF.equals(i.getAction())) { hush(); away = false; show(); return; }
            // A phone with no lock may send only SCREEN_ON. USER_PRESENT means unlocked, even if the lock is still sliding away.
            if (Intent.ACTION_USER_PRESENT.equals(i.getAction()) || !getSystemService(KeyguardManager.class).isKeyguardLocked()) main.postDelayed(speak, 600);
        }
    };

    /** After any change: starts, stops or repaints the bag to match the settings, and repaints the widget. */
    static void sync(Context c) {
        Context app = c.getApplicationContext();
        HomeWidget.paint(app);
        new Handler(Looper.getMainLooper()).post(() -> {
            boolean want = Store.get(app).on("eyes", true) && Settings.canDrawOverlays(app);
            if (live != null) {
                if (want) live.paint(); else live.stopSelf();
            } else if (want) {
                try { app.startForegroundService(new Intent(app, BubbleService.class)); }
                catch (IllegalStateException e) { /* Not allowed from the background now. The next time the app opens starts it. */ }
            }
        });
    }

    static void cover(Context c, int by) {
        covered = Math.max(0, covered + by);
        if (live != null) live.show();
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int id) { return START_STICKY; }

    @Override public void onCreate() {
        super.onCreate();
        store = Store.get(this);
        wm = getSystemService(WindowManager.class);
        foreground();
        if (!store.on("eyes", true) || !Settings.canDrawOverlays(this)) { stopSelf(); return; }
        live = this;
        build();
        IntentFilter f = new IntentFilter(Intent.ACTION_USER_PRESENT);
        f.addAction(Intent.ACTION_SCREEN_ON);
        f.addAction(Intent.ACTION_SCREEN_OFF);
        registerReceiver(wake, f);
        paint();
        show();
    }

    @Override public void onDestroy() {
        if (live == this) {
            live = null;
            unregisterReceiver(wake);
            main.removeCallbacksAndMessages(null);
            if (slide != null) slide.cancel();
            hush();
            for (View v : new View[]{ball, bin}) wm.removeViewImmediate(v);
        }
        super.onDestroy();
    }

    private void foreground() {
        NotificationChannel ch = new NotificationChannel(CHANNEL, "الزر العائم", NotificationManager.IMPORTANCE_MIN);
        ch.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(ch);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent add = PendingIntent.getActivity(this, 1, new Intent(this, QuickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, CHANNEL).setSmallIcon(R.drawable.ic_mono).setColor(getColor(R.color.brand))
                .setContentTitle("Masrofy شغال").setContentText("الزر العائم جاهز للتسجيل").setContentIntent(open).setOngoing(true)
                .addAction(new Notification.Action.Builder(null, getString(R.string.add), add).build()).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, n);
    }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private WindowManager.LayoutParams at(int w, int h) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }

    @SuppressWarnings("deprecation")
    private Point screen() {
        Point p = new Point();
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Rect r = wm.getMaximumWindowMetrics().getBounds();
            p.set(r.width(), r.height());
        } else wm.getDefaultDisplay().getRealSize(p);
        return p;
    }

    private void build() {
        ball = new ImageView(this);
        ball.setContentDescription("سجل حاجة في Masrofy");
        ball.setElevation(dp(6));
        ball.setOnTouchListener(new Drag());
        ball.setOnClickListener(this::record);
        ballAt = at(dp(64), dp(64));

        face = Typeface.createFromAsset(getAssets(), "fonts/say.ttf");

        bin = new ImageView(this);
        bin.setImageResource(R.drawable.ic_bin);
        bin.setScaleX(.82f);
        bin.setScaleY(.82f);
        bin.setVisibility(View.GONE);
        binAt = at(dp(64), dp(64));

        rightSide = !"left".equals(store.setting("side", "left"));
        place();
        wm.addView(bin, binAt);
        wm.addView(ball, ballAt);
    }

    private void place() {
        Point s = screen();
        float y;
        try { y = Float.parseFloat(store.setting("high", ".32")); } catch (NumberFormatException e) { y = .32f; }
        ballAt.x = edge(s);
        ballAt.y = Math.max(dp(40), Math.min(s.y - dp(130), Math.round(y * s.y)));
        binAt.x = (s.x - binAt.width) / 2;
        binAt.y = s.y - dp(150);
    }

    private int edge(Point s) { return rightSide ? s.x - ballAt.width - dp(4) : dp(4); }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (live != this) return;
        hush();
        place();
        wm.updateViewLayout(ball, ballAt);
        wm.updateViewLayout(bin, binAt);
        paint();
    }

    private void show() {
        ball.setVisibility(away || covered > 0 ? View.GONE : View.VISIBLE);
        if (covered > 0) hush();
    }

    private void paint() {
        left = store.month().left();
        ball.setImageDrawable(new Bag(left));
    }

    private void record(View v) {
        Feel.play(v, "tap");
        hush();
        startActivity(new Intent(this, QuickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private void speak() {
        if (says != null || away || covered > 0 || !getSystemService(PowerManager.class).isInteractive()) return;
        // Kept in the settings, so a restart does not ask again. A clock set back does not silence it.
        long now = System.currentTimeMillis(), since = now - store.time("asked");
        if (since >= 0 && since < EVERY_MS) return;
        store.put("asked", now);
        paint();
        int pal = dp(76);
        TextView text = new TextView(this);
        text.setText("f".equals(store.setting("sex", "m")) ? "قوليلي، إيه آخر حاجة اشتريتيها للبيت؟" : "قولي، إيه آخر حاجة اشتريتها للبيت؟");
        text.setTextColor(0xFFFFFFFF);
        text.setTextSize(13);
        text.setTypeface(face);
        text.setTextDirection(View.TEXT_DIRECTION_RTL);
        text.setPadding(dp(14), dp(8), dp(14), dp(9));
        text.setMaxWidth(Math.min(dp(262), screen().x - pal - dp(16)));
        // Round all over but for the corner that points at the bag.
        float big = dp(18), tip = dp(5), r = rightSide ? tip : big, l = rightSide ? big : tip;
        GradientDrawable card = new GradientDrawable();
        card.setColor(getColor(R.color.say));
        card.setCornerRadii(new float[]{big, big, big, big, r, r, l, l});
        text.setBackground(card);

        Bag bag = new Bag(left);
        ImageView face = new ImageView(this);
        face.setImageDrawable(bag);
        LinearLayout box = new LinearLayout(this);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        box.setGravity(Gravity.CENTER_VERTICAL);
        box.setClipChildren(false);
        box.addView(text, new LinearLayout.LayoutParams(-2, -2));
        LinearLayout.LayoutParams beside = new LinearLayout.LayoutParams(pal, pal);
        if (rightSide) beside.leftMargin = -dp(3); else beside.rightMargin = -dp(3);
        box.addView(face, rightSide ? 1 : 0, beside);
        for (View v : new View[]{text, face}) v.setOnClickListener(this::record);

        box.measure(0, 0);
        WindowManager.LayoutParams p = at(box.getMeasuredWidth(), box.getMeasuredHeight());
        int out = (pal - ballAt.width) / 2, x = rightSide ? ballAt.x + ballAt.width + out - p.width : ballAt.x - out;
        p.x = Math.max(0, Math.min(screen().x - p.width, x));
        p.y = ballAt.y + (ballAt.height - p.height) / 2;
        says = box;
        wm.addView(box, p);

        face.setScaleX(.4f);
        face.setScaleY(.4f);
        face.setAlpha(0f);
        text.setAlpha(0f);
        text.setTranslationX(dp(rightSide ? 12 : -12));
        ball.animate().alpha(0).setDuration(140).start();
        face.animate().alpha(1).scaleX(1).scaleY(1).setDuration(420).setInterpolator(new OvershootInterpolator(1.4f)).start();
        text.animate().alpha(1).translationX(0).setStartDelay(200).setDuration(280).start();
        blink = ValueAnimator.ofFloat(0, 1, 0);
        blink.setStartDelay(900);
        blink.setDuration(320);
        blink.addUpdateListener(a -> bag.blink((float) a.getAnimatedValue()));
        blink.start();
        main.postDelayed(fade, SPEAK_MS);
    }

    /** The question slips back into the button. */
    private void fade() {
        if (says == null) return;
        says.animate().alpha(0).setDuration(260).withEndAction(this::hush).start();
        ball.animate().alpha(1).setDuration(260).start();
    }

    private void hush() {
        main.removeCallbacks(fade);
        if (says == null) return;
        View old = says;
        says = null;
        blink.cancel();
        old.animate().cancel();
        wm.removeViewImmediate(old);
        ball.animate().cancel();
        ball.setAlpha(1f);
    }

    private final class Drag implements View.OnTouchListener {
        private float downX, downY;
        private int fromX, fromY;
        private boolean moving, onBin;

        @Override public boolean onTouch(View v, MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    if (slide != null) slide.cancel();
                    downX = e.getRawX(); downY = e.getRawY();
                    fromX = ballAt.x; fromY = ballAt.y;
                    moving = onBin = false;
                    v.animate().scaleX(.92f).scaleY(.92f).setDuration(90).start();
                    return true;
                case MotionEvent.ACTION_MOVE:
                    follow(v, e);
                    return true;
                default:
                    // A slow phone can skip the last moves, so the finger's final place counts too.
                    if (e.getActionMasked() == MotionEvent.ACTION_UP) follow(v, e);
                    v.animate().scaleX(1).scaleY(1).setDuration(120).start();
                    bin.setVisibility(View.GONE);
                    if (moving && onBin) { Feel.play(v, "heavy"); away = true; place(); wm.updateViewLayout(ball, ballAt); show(); return true; }
                    if (moving) settle();
                    else if (e.getActionMasked() == MotionEvent.ACTION_UP) v.performClick();
                    return true;
            }
        }

        private void follow(View v, MotionEvent e) {
            float dx = e.getRawX() - downX, dy = e.getRawY() - downY;
            if (!moving && Math.hypot(dx, dy) < ViewConfiguration.get(BubbleService.this).getScaledTouchSlop()) return;
            if (!moving) { moving = true; hush(); bin.setVisibility(View.VISIBLE); }
            ballAt.x = fromX + Math.round(dx);
            ballAt.y = fromY + Math.round(dy);
            wm.updateViewLayout(ball, ballAt);
            boolean near = Math.hypot(ballAt.x - binAt.x, ballAt.y - binAt.y) < dp(60);
            if (near == onBin) return;
            onBin = near;
            bin.animate().scaleX(near ? 1f : .82f).scaleY(near ? 1f : .82f).setDuration(120).start();
            if (near) Feel.play(v, "tap");
        }
    }

    private void settle() {
        Point s = screen();
        rightSide = ballAt.x + ballAt.width / 2 > s.x / 2;
        ballAt.y = Math.max(dp(40), Math.min(s.y - dp(130), ballAt.y));
        store.put("side", rightSide ? "right" : "left");
        store.put("high", ballAt.y / (float) s.y);
        slide = ValueAnimator.ofInt(ballAt.x, edge(s));
        slide.setDuration(260);
        slide.setInterpolator(new OvershootInterpolator(1.1f));
        slide.addUpdateListener(a -> { ballAt.x = (int) a.getAnimatedValue(); if (live == this) wm.updateViewLayout(ball, ballAt); });
        slide.start();
    }
}
