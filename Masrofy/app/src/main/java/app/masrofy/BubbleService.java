package app.masrofy;

import android.animation.ValueAnimator;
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
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.view.animation.OvershootInterpolator;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** The floating purse. Every so often it says what was bought last; a tap records something new. */
public final class BubbleService extends Service {
    private static final String CHANNEL = "bubble";
    private static final long SPEAK_MS = 7000;
    private static BubbleService live;
    /** How many of our own screens are open. The purse steps aside for them. */
    private static int covered;

    private final Handler main = new Handler(Looper.getMainLooper());
    private Store store;
    private WindowManager wm;
    private ImageView ball, bin;
    private LinearLayout says;
    private TextView line1, line2;
    private WindowManager.LayoutParams ballAt, saysAt, binAt;
    private ValueAnimator slide;
    private long spokeAt;
    private boolean rightSide;
    private final Runnable speak = this::speak, hush = this::hush;

    private final BroadcastReceiver wake = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { schedule(); }
    };

    /** Starts, stops or repaints the purse to match the settings. */
    static void sync(Context c) {
        Context app = c.getApplicationContext();
        new Handler(Looper.getMainLooper()).post(() -> {
            boolean want = Store.get(app).on("bubble", false) && Settings.canDrawOverlays(app);
            if (live != null) {
                if (want) { live.paint(); live.schedule(); } else live.stopSelf();
            } else if (want) {
                try { app.startForegroundService(new Intent(app, BubbleService.class)); }
                catch (IllegalStateException e) { /* Not allowed from the background now. The next time the app opens starts it. */ }
            }
        });
    }

    /** Something was just recorded: say it as soon as our screens are gone. */
    static void changed(Context c) {
        new Handler(Looper.getMainLooper()).post(() -> { if (live != null) live.spokeAt = 0; });
        sync(c);
    }

    static void cover(Context c, int by) {
        covered = Math.max(0, covered + by);
        if (live != null) { live.show(); live.schedule(); }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int id) { return START_STICKY; }

    @Override public void onCreate() {
        super.onCreate();
        store = Store.get(this);
        wm = getSystemService(WindowManager.class);
        foreground();
        if (!Settings.canDrawOverlays(this)) { stopSelf(); return; }
        live = this;
        build();
        IntentFilter f = new IntentFilter(Intent.ACTION_USER_PRESENT);
        f.addAction(Intent.ACTION_SCREEN_ON);
        registerReceiver(wake, f);
        paint();
        show();
        schedule();
    }

    @Override public void onDestroy() {
        if (live == this) {
            live = null;
            unregisterReceiver(wake);
            main.removeCallbacksAndMessages(null);
            if (slide != null) slide.cancel();
            for (View v : new View[]{ball, says, bin}) wm.removeViewImmediate(v);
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
        ball.setOnClickListener(v -> {
            Feel.play(v, "tap");
            startActivity(new Intent(this, QuickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        });
        ballAt = at(dp(64), dp(64));

        Typeface face = Typeface.create("sans-serif-medium", Typeface.NORMAL);
        line1 = new TextView(this);
        line1.setTextSize(14.5f);
        line1.setTypeface(face);
        line1.setMaxLines(2);
        line1.setEllipsize(TextUtils.TruncateAt.END);
        line2 = new TextView(this);
        line2.setTextSize(12.5f);
        says = new LinearLayout(this);
        says.setOrientation(LinearLayout.VERTICAL);
        says.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        says.setPadding(dp(16), dp(10), dp(16), dp(11));
        says.addView(line1);
        says.addView(line2);
        for (TextView t : new TextView[]{line1, line2}) { t.setTextDirection(View.TEXT_DIRECTION_RTL); t.setMaxWidth(dp(230)); }
        says.setOnClickListener(v -> { Feel.play(v, "tap"); hush(); startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); });
        says.setVisibility(View.GONE);
        saysAt = at(-2, -2);

        bin = new ImageView(this);
        bin.setImageResource(R.drawable.ic_bin);
        bin.setScaleX(.82f);
        bin.setScaleY(.82f);
        bin.setVisibility(View.GONE);
        binAt = at(dp(64), dp(64));

        rightSide = !"left".equals(store.setting("side", "left"));
        place();
        wm.addView(bin, binAt);
        wm.addView(says, saysAt);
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
        ball.setVisibility(covered > 0 ? View.GONE : View.VISIBLE);
        if (covered > 0) hush();
    }

    private void paint() {
        String mood = Store.mood(store.month());
        ball.setImageResource(mood.equals("over") ? R.drawable.purse_over : mood.equals("care") ? R.drawable.purse_care : R.drawable.purse_ok);
        String look = store.setting("look", "auto");
        boolean dark = look.equals("night") || look.equals("auto")
                && (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        GradientDrawable card = new GradientDrawable();
        card.setColor(dark ? 0xFF16372F : Color.WHITE);
        card.setStroke(dp(1), dark ? 0xFF2A5548 : 0xFFD3E9E0);
        card.setCornerRadius(dp(22));
        says.setBackground(card);
        line1.setTextColor(dark ? 0xFFEAF6F1 : 0xFF12332B);
        line2.setTextColor(dark ? 0xFFA9CCC0 : 0xFF4C6B62);
    }

    /** Waits only while the screen is on; a dark screen has nobody to talk to. */
    private void schedule() {
        main.removeCallbacks(speak);
        int every = store.number("every", 60);
        if (every <= 0 || covered > 0 || !getSystemService(PowerManager.class).isInteractive()) return;
        long due = spokeAt == 0 ? 1200 : spokeAt + every * 60_000L - SystemClock.elapsedRealtime();
        main.postDelayed(speak, Math.max(1200, due));
    }

    private void speak() {
        if (covered > 0 || !getSystemService(PowerManager.class).isInteractive()) return;
        if (getSystemService(android.app.KeyguardManager.class).isKeyguardLocked()) return; // USER_PRESENT tries again
        boolean hide = store.on("hide", false);
        Store.Last last = store.last();
        if (last == null) {
            line1.setText("لسه مفيش مشتريات متسجلة");
            line2.setText("دوسة على الكيس تسجل أول حاجة");
        } else {
            String name = last.name.isEmpty() ? Store.category(last.cat) : last.name;
            // The isolates keep an English name or a number from reordering the Arabic around it.
            line1.setText("آخر حاجة: \u2068" + name + "\u2069" + (hide ? "" : " بـ \u2068" + Store.money(last.amount) + "\u2069"));
            Store.Month m = store.month();
            String rest = hide || m.budget <= 0 ? "" : m.spent > m.budget ? " · زيادة \u2068" + Store.money(m.spent - m.budget) + "\u2069"
                    : " · فاضل \u2068" + Store.money(m.budget - m.spent) + "\u2069";
            line2.setText(Store.ago(last.at) + rest);
        }
        paint();
        spokeAt = SystemClock.elapsedRealtime();
        says.measure(0, 0);
        saysAt.x = rightSide ? ballAt.x - says.getMeasuredWidth() - dp(6) : ballAt.x + ballAt.width + dp(6);
        saysAt.y = ballAt.y + (ballAt.height - says.getMeasuredHeight()) / 2;
        wm.updateViewLayout(says, saysAt);
        says.setVisibility(View.VISIBLE);
        says.setAlpha(0);
        says.setPivotX(rightSide ? says.getMeasuredWidth() : 0);
        says.setScaleX(.7f);
        says.setScaleY(.7f);
        says.animate().alpha(1).scaleX(1).scaleY(1).setDuration(260).setInterpolator(new OvershootInterpolator(1.4f)).start();
        ball.animate().rotation(-10).setDuration(120).withEndAction(() -> ball.animate().rotation(0).setDuration(320).setInterpolator(new OvershootInterpolator(4)).start()).start();
        main.removeCallbacks(hush);
        main.postDelayed(hush, SPEAK_MS);
        schedule();
    }

    private void hush() {
        main.removeCallbacks(hush);
        says.animate().cancel();
        says.setVisibility(View.GONE);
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
                    if (moving && onBin) { Feel.play(v, "heavy"); store.put("bubble", "0"); stopSelf(); return true; }
                    if (moving) settle();
                    else if (e.getActionMasked() == MotionEvent.ACTION_UP) v.performClick();
                    return true;
            }
        }

        private void follow(View v, MotionEvent e) {
            float dx = e.getRawX() - downX, dy = e.getRawY() - downY;
            if (!moving && Math.hypot(dx, dy) < ViewConfiguration.get(BubbleService.this).getScaledTouchSlop()) return;
            if (!moving) { moving = true; Feel.play(v, "pick"); hush(); bin.setVisibility(View.VISIBLE); }
            ballAt.x = fromX + Math.round(dx);
            ballAt.y = fromY + Math.round(dy);
            wm.updateViewLayout(ball, ballAt);
            boolean near = Math.hypot(ballAt.x - binAt.x, ballAt.y - binAt.y) < dp(60);
            if (near == onBin) return;
            onBin = near;
            bin.animate().scaleX(near ? 1f : .82f).scaleY(near ? 1f : .82f).setDuration(120).start();
            Feel.play(v, near ? "tap" : "pick");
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
