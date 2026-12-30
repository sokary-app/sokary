package app.masrofy;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Calendar;
import java.util.Locale;

/** Everything the app remembers. Money is whole piastres, so sums never drift. */
final class Store extends SQLiteOpenHelper {
    static final long MAX = 1_000_000_000L; // 10 million pounds in piastres
    private static Store one;
    private final SharedPreferences prefs;

    static synchronized Store get(Context c) {
        if (one == null) one = new Store(c.getApplicationContext());
        return one;
    }

    private Store(Context c) {
        super(c, "masrofy.db", null, 1);
        prefs = c.getSharedPreferences("settings", Context.MODE_PRIVATE);
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE items(id TEXT PRIMARY KEY, amount INTEGER NOT NULL, name TEXT NOT NULL, cat TEXT NOT NULL, at INTEGER NOT NULL)");
        db.execSQL("CREATE INDEX items_at ON items(at)");
        // A budget holds from its month until a later month sets another.
        db.execSQL("CREATE TABLE budgets(month TEXT PRIMARY KEY, amount INTEGER NOT NULL)");
    }

    @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }

    String setting(String key, String fallback) { return prefs.getString(key, fallback); }

    void setting(String key, Object value) { prefs.edit().putString(key, String.valueOf(value)).apply(); }

    boolean on(String key, boolean fallback) { return "1".equals(setting(key, fallback ? "1" : "0")); }

    int number(String key, int fallback) {
        try { return Integer.parseInt(setting(key, "")); } catch (NumberFormatException e) { return fallback; }
    }

    synchronized JSONObject all() throws JSONException {
        JSONObject settings = new JSONObject();
        for (String k : prefs.getAll().keySet()) settings.put(k, prefs.getAll().get(k));
        JSONArray items = new JSONArray();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT id,amount,name,cat,at FROM items ORDER BY at DESC, rowid DESC", null)) {
            while (c.moveToNext())
                items.put(new JSONObject().put("id", c.getString(0)).put("amount", c.getLong(1))
                        .put("name", c.getString(2)).put("cat", c.getString(3)).put("at", c.getLong(4)));
        }
        JSONObject budgets = new JSONObject();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT month,amount FROM budgets", null)) {
            while (c.moveToNext()) budgets.put(c.getString(0), c.getLong(1));
        }
        return new JSONObject().put("settings", settings).put("items", items).put("budgets", budgets);
    }

    /** Returns false for a row that makes no sense, so nothing broken is ever stored. */
    synchronized boolean save(JSONObject o) {
        String id = o.optString("id"), cat = o.optString("cat"), name = o.optString("name").trim();
        long amount = o.optLong("amount"), at = o.optLong("at");
        if (!id.matches("[a-z0-9]{4,40}") || !cat.matches("[a-z]{2,12}") || amount <= 0 || amount > MAX || at <= 0) return false;
        ContentValues v = new ContentValues();
        v.put("id", id);
        v.put("amount", amount);
        v.put("name", name.length() > 60 ? name.substring(0, 60) : name);
        v.put("cat", cat);
        v.put("at", at);
        return getWritableDatabase().insertWithOnConflict("items", null, v, SQLiteDatabase.CONFLICT_REPLACE) != -1;
    }

    synchronized void delete(String id) { getWritableDatabase().delete("items", "id=?", new String[]{id}); }

    synchronized boolean budget(String month, long amount) {
        if (!month.matches("\\d{4}-\\d{2}") || amount <= 0 || amount > MAX) return false;
        ContentValues v = new ContentValues();
        v.put("month", month);
        v.put("amount", amount);
        return getWritableDatabase().insertWithOnConflict("budgets", null, v, SQLiteDatabase.CONFLICT_REPLACE) != -1;
    }

    /** Adds a backup to what is here, all of it or none of it. Returns the rows read, or -1. */
    synchronized int restore(JSONObject o) {
        JSONArray items = o.optJSONArray("items");
        JSONObject budgets = o.optJSONObject("budgets");
        if (!"masrofy".equals(o.optString("app")) || items == null) return -1;
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int i = 0; i < items.length(); i++) {
                JSONObject row = items.optJSONObject(i);
                if (row == null || !save(row)) return -1;
            }
            if (budgets != null)
                for (java.util.Iterator<String> k = budgets.keys(); k.hasNext(); ) {
                    String month = k.next();
                    if (!budget(month, budgets.optLong(month))) return -1;
                }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return items.length();
    }

    static final class Last { String name, cat; long amount, at; }

    synchronized Last last() {
        try (Cursor c = getReadableDatabase().rawQuery("SELECT name,cat,amount,at FROM items ORDER BY at DESC, rowid DESC LIMIT 1", null)) {
            if (!c.moveToFirst()) return null;
            Last l = new Last();
            l.name = c.getString(0);
            l.cat = c.getString(1);
            l.amount = c.getLong(2);
            l.at = c.getLong(3);
            return l;
        }
    }

    static final class Month { long budget, spent; double elapsed; }

    /** The current budget month. It starts on the day the user picked, not always on the 1st. */
    synchronized Month month() {
        Calendar from = Calendar.getInstance();
        int start = Math.max(1, Math.min(28, number("start", 1)));
        if (from.get(Calendar.DAY_OF_MONTH) < start) from.add(Calendar.MONTH, -1);
        from.set(Calendar.DAY_OF_MONTH, start);
        for (int f : new int[]{Calendar.HOUR_OF_DAY, Calendar.MINUTE, Calendar.SECOND, Calendar.MILLISECOND}) from.set(f, 0);
        Calendar to = (Calendar) from.clone();
        to.add(Calendar.MONTH, 1);
        String key = String.format(Locale.US, "%04d-%02d", from.get(Calendar.YEAR), from.get(Calendar.MONTH) + 1);
        Month m = new Month();
        long a = from.getTimeInMillis(), b = to.getTimeInMillis();
        m.elapsed = (System.currentTimeMillis() - a) / (double) (b - a);
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT COALESCE(SUM(amount),0) FROM items WHERE at>=? AND at<?", new String[]{"" + a, "" + b})) {
            c.moveToFirst();
            m.spent = c.getLong(0);
        }
        try (Cursor c = db.rawQuery("SELECT amount FROM budgets ORDER BY month<=? DESC, CASE WHEN month<=? THEN month END DESC, month LIMIT 1", new String[]{key, key})) {
            if (c.moveToFirst()) m.budget = c.getLong(0);
        }
        return m;
    }

    /** Same rule as mood() in app.js. */
    static String mood(Month m) {
        if (m.budget <= 0) return "ok";
        double r = m.spent / (double) m.budget;
        return r >= 1 ? "over" : r >= .85 || (r > .3 && r > m.elapsed + .15) ? "care" : "ok";
    }

    static String money(long piastres) {
        return new DecimalFormat("#,##0.##", new DecimalFormatSymbols(Locale.US)).format(piastres / 100.0) + " ج";
    }

    static String ago(long at) {
        long min = Math.max(0, (System.currentTimeMillis() - at) / 60000);
        if (min < 2) return "دلوقتي";
        if (min < 60) return "من " + count(min, "دقيقة", "دقيقتين", "دقايق");
        if (min < 24 * 60) return "من " + count(min / 60, "ساعة", "ساعتين", "ساعات");
        return "من " + count(min / 1440, "يوم", "يومين", "أيام");
    }

    private static String count(long n, String one, String two, String few) {
        return n == 1 ? one : n == 2 ? two : n + " " + (n <= 10 ? few : one);
    }

    static String category(String id) {
        switch (id) {
            case "groc": return "بقالة";
            case "veg": return "خضار وفاكهة";
            case "meat": return "لحوم وفراخ";
            case "bread": return "عيش ومخبوزات";
            case "clean": return "منظفات";
            case "bills": return "فواتير";
            case "rent": return "إيجار وأقساط";
            case "move": return "مواصلات";
            case "health": return "أدوية وعلاج";
            case "edu": return "مدارس ودروس";
            case "eat": return "أكل بره";
            case "wear": return "لبس";
            case "fix": return "أجهزة وصيانة";
            case "fun": return "خروج وهدايا";
            default: return "حاجات تانية";
        }
    }
}
