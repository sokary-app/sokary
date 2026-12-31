package app.masrofy;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.Locale;

/** Once a day: the backup file and the fixed expenses that are due. Also every notice the app shows, and "paid" on one of them. */
public final class Daily extends BroadcastReceiver {
    private static final String CHANNEL = "alerts", PAY = "app.masrofy.PAY";
    private static final int HOUR = 10;

    @Override public void onReceive(Context c, Intent i) {
        if (PAY.equals(i.getAction())) { pay(c, i.getStringExtra("bill")); return; }
        HomeWidget.paint(c);
        run(c);
    }

    /** The alarm can be late or lost on some phones, so opening the app and unlocking the phone call run() too. */
    static void plan(Context c) {
        Calendar at = Calendar.getInstance();
        at.set(Calendar.HOUR_OF_DAY, HOUR);
        at.set(Calendar.MINUTE, 5);
        if (at.getTimeInMillis() <= System.currentTimeMillis()) at.add(Calendar.DAY_OF_MONTH, 1);
        c.getSystemService(AlarmManager.class).setInexactRepeating(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), AlarmManager.INTERVAL_DAY,
                PendingIntent.getBroadcast(c, 0, new Intent(c, Daily.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        run(c);
    }

    static synchronized void run(Context c) {
        Context app = c.getApplicationContext();
        Store store = Store.get(app);
        Calendar now = Calendar.getInstance();
        String day = String.format(Locale.US, "%tF", now);
        if (!store.setting("auto", "").isEmpty() && !day.equals(store.setting("autoday", ""))) {
            store.put("autoday", day);
            new Thread(() -> backup(app)).start();
        }
        if (now.get(Calendar.HOUR_OF_DAY) >= HOUR && !day.equals(store.setting("billday", ""))) {
            store.put("billday", day);
            due(app, store);
        }
    }

    /** Writes over the file the user chose. An empty app never replaces a file that may hold everything. */
    static boolean backup(Context c) {
        Store store = Store.get(c);
        try {
            String text = store.backup();
            if (new JSONObject(text).getJSONArray("items").length() == 0) return true;
            try (OutputStream o = c.getContentResolver().openOutputStream(Uri.parse(store.setting("auto", "")), "wt")) {
                o.write(text.getBytes(StandardCharsets.UTF_8));
            }
            store.put("backup", System.currentTimeMillis());
            store.put("autobad", "0");
            return true;
        } catch (Exception e) {
            // The file was deleted, or its app is gone. The settings page says so.
            if (!store.on("autobad", false)) notice(c, 3, "النسخة اليومية وقفت", "مكان الملف مش موجود، ومحتاجة مكان جديد من الضبط.", null);
            store.put("autobad", "1");
            return false;
        }
    }

    /** One notice on the day, and one more three days late. */
    private static void due(Context c, Store store) {
        if (!store.on("alerts", true)) return;
        Store.Month m = store.month();
        for (Store.Bill b : m.bills) {
            long late = Math.round((System.currentTimeMillis() - b.due) / 864e5 - .5);
            if (b.paid || late < 0) continue;
            String key = "due" + b.id, stage = m.from + (late >= 3 ? ":2" : ":1");
            String told = store.setting(key, "");
            if (told.equals(stage) || told.equals(m.from + ":2")) continue;
            store.put(key, stage);
            notice(c, b.id.hashCode(), (late == 0 ? "النهارده ميعاد: " : "لسه ماتدفعتش: ") + b.name, money(b.amount) + " ج، محجوزين من مصروف الشهر", b.id);
        }
    }

    static String money(long piastres) {
        return piastres % 100 == 0 ? String.format(Locale.US, "%,d", piastres / 100) : String.format(Locale.US, "%,.2f", piastres / 100.0);
    }

    static void notice(Context c, int id, String title, String text, String bill) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "تنبيهات المصروف", NotificationManager.IMPORTANCE_HIGH));
        int keep = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        Intent open = bill == null ? new Intent(c, MainActivity.class) : new Intent(c, QuickActivity.class).putExtra("bill", bill);
        Notification.Builder n = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_mono).setColor(c.getColor(R.color.brand))
                .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, id, open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), keep));
        if (bill != null) n.addAction(new Notification.Action.Builder(null, "دفعتها", PendingIntent.getBroadcast(c, id,
                new Intent(c, Daily.class).setAction(PAY).putExtra("bill", bill), keep)).build());
        nm.notify(id, n.build());
    }

    /** Records the expense with its usual amount, unless it is paid by now. */
    private static void pay(Context c, String id) {
        if (id == null) return;
        Store store = Store.get(c);
        c.getSystemService(NotificationManager.class).cancel(id.hashCode());
        for (Store.Bill b : store.month().bills) {
            if (!b.id.equals(id) || b.paid) continue;
            long now = System.currentTimeMillis();
            try {
                store.save(new JSONObject().put("id", "p" + Long.toString(now, 36) + id.substring(Math.max(0, id.length() - 4))).put("amount", b.amount).put("name", b.name).put("cat", b.cat).put("at", now).put("bill", id));
            } catch (JSONException e) { return; }
            BubbleService.sync(c);
            android.widget.Toast.makeText(c, "اتسجلت: " + b.name, android.widget.Toast.LENGTH_SHORT).show();
        }
    }
}
