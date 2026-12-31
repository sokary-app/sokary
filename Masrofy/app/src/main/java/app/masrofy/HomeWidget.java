package app.masrofy;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** The house and the money left, on the home screen. */
public final class HomeWidget extends AppWidgetProvider {
    private static final int[] SKY = {R.drawable.sky0, R.drawable.sky1, R.drawable.sky2, R.drawable.sky3},
            HOUSE = {R.drawable.house0, R.drawable.house1, R.drawable.house2, R.drawable.house3}, INK = {0xFF12344A, 0xFF3B1420, 0xFFFFFFFF, 0xFFFFFFFF};

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { paint(c); }

    static void paint(Context c) {
        AppWidgetManager wm = AppWidgetManager.getInstance(c);
        ComponentName me = new ComponentName(c, HomeWidget.class);
        if (wm == null || wm.getAppWidgetIds(me).length == 0) return;
        Store store = Store.get(c);
        Store.Month m = store.month();
        float left = m.left();
        int g = left > .8f ? 0 : left > .45f ? 1 : left > 0 ? 2 : 3, keep = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        boolean none = m.budget <= 0, hidden = store.on("lock", false);
        long rest = m.budget - m.spent;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setInt(R.id.box, "setBackgroundResource", SKY[g]);
        v.setImageViewResource(R.id.house, HOUSE[g]);
        v.setTextViewText(R.id.say, none ? "اتصرف الشهر ده" : rest < 0 ? "المصروف خلص، وزيادة" : "فاضل في البيت");
        // With the lock on, the amount stays inside the app.
        v.setTextViewText(R.id.sum, hidden ? "•••" : Daily.money(Math.round(Math.abs(none ? m.spent : rest) / 100.0) * 100));
        v.setTextViewText(R.id.of, none || hidden ? "" : "من " + Daily.money(m.budget) + " ج");
        for (int id : new int[]{R.id.say, R.id.sum, R.id.of}) v.setTextColor(id, INK[g]);
        v.setOnClickPendingIntent(R.id.box, PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), keep));
        v.setOnClickPendingIntent(R.id.add, PendingIntent.getActivity(c, 3, new Intent(c, QuickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), keep));
        wm.updateAppWidget(me, v);
    }
}
