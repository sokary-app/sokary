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

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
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
        super(c, "masrofy.db", null, 2);
        prefs = c.getSharedPreferences("settings", Context.MODE_PRIVATE);
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE items(id TEXT PRIMARY KEY, amount INTEGER NOT NULL, name TEXT NOT NULL, cat TEXT NOT NULL, at INTEGER NOT NULL)");
        db.execSQL("CREATE INDEX items_at ON items(at)");
        // A budget holds from its month until a later month sets another.
        db.execSQL("CREATE TABLE budgets(month TEXT PRIMARY KEY, amount INTEGER NOT NULL)");
        onUpgrade(db, 1, 2);
    }

    /**
     * things: a fixed expense paid each month on a day (bill), the most to spend on a kind in a month (limit),
     * money added to one month alone (extra), and what is to be bought (want).
     * items.bill is the fixed expense that the purchase paid.
     */
    @Override public void onUpgrade(SQLiteDatabase db, int from, int to) {
        if (from >= 2) return;
        db.execSQL("ALTER TABLE items ADD COLUMN bill TEXT NOT NULL DEFAULT ''");
        db.execSQL("CREATE TABLE things(id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, cat TEXT NOT NULL, amount INTEGER NOT NULL, day INTEGER NOT NULL, at INTEGER NOT NULL)");
    }

    String setting(String key, String fallback) { return prefs.getString(key, fallback); }

    void put(String key, Object value) { prefs.edit().putString(key, String.valueOf(value)).apply(); }

    boolean on(String key, boolean fallback) { return "1".equals(setting(key, fallback ? "1" : "0")); }

    int number(String key, int fallback) {
        try { return Integer.parseInt(setting(key, "")); } catch (NumberFormatException e) { return fallback; }
    }

    long time(String key) {
        try { return Long.parseLong(setting(key, "")); } catch (NumberFormatException e) { return 0; }
    }

    synchronized JSONObject all() throws JSONException {
        JSONObject settings = new JSONObject();
        for (String k : prefs.getAll().keySet()) settings.put(k, prefs.getAll().get(k));
        JSONArray items = new JSONArray();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT id,amount,name,cat,at,bill FROM items ORDER BY at DESC, rowid DESC", null)) {
            while (c.moveToNext()) {
                JSONObject i = new JSONObject().put("id", c.getString(0)).put("amount", c.getLong(1))
                        .put("name", c.getString(2)).put("cat", c.getString(3)).put("at", c.getLong(4));
                items.put(c.getString(5).isEmpty() ? i : i.put("bill", c.getString(5)));
            }
        }
        JSONObject budgets = new JSONObject();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT month,amount FROM budgets", null)) {
            while (c.moveToNext()) budgets.put(c.getString(0), c.getLong(1));
        }
        return new JSONObject().put("settings", settings).put("items", items).put("budgets", budgets).put("things", things(""));
    }

    /** One kind, or every kind for "". */
    synchronized JSONArray things(String kind) throws JSONException {
        JSONArray all = new JSONArray();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT id,kind,name,cat,amount,day,at FROM things WHERE kind=? OR ?='' ORDER BY at, rowid", new String[]{kind, kind})) {
            while (c.moveToNext())
                all.put(new JSONObject().put("id", c.getString(0)).put("kind", c.getString(1)).put("name", c.getString(2)).put("cat", c.getString(3))
                        .put("amount", c.getLong(4)).put("day", c.getInt(5)).put("at", c.getLong(6)));
        }
        return all;
    }

    /** The same file the settings page saves. */
    String backup() throws JSONException {
        JSONObject o = all();
        JSONObject s = new JSONObject().put("start", setting("start", "1")).put("sex", setting("sex", "m"));
        return o.put("app", "masrofy").put("version", 2).put("settings", s).toString();
    }

    /** Returns false for a row that makes no sense, so nothing broken is ever stored. */
    synchronized boolean save(JSONObject o) {
        String id = o.optString("id"), cat = o.optString("cat"), bill = o.optString("bill"), name = o.optString("name").trim();
        long amount = o.optLong("amount"), at = o.optLong("at");
        if (!id.matches("[a-z0-9]{4,40}") || !cat.matches("[a-z]{2,12}") || amount <= 0 || amount > MAX || at <= 0 || !bill.matches("|[a-z0-9]{4,40}")) return false;
        ContentValues v = new ContentValues();
        v.put("bill", bill);
        v.put("id", id);
        v.put("amount", amount);
        v.put("name", name.length() > 60 ? name.substring(0, 60) : name);
        v.put("cat", cat);
        v.put("at", at);
        return getWritableDatabase().insertWithOnConflict("items", null, v, SQLiteDatabase.CONFLICT_REPLACE) != -1;
    }

    synchronized void delete(String id) { getWritableDatabase().delete("items", "id=?", new String[]{id}); }

    synchronized boolean thing(JSONObject o) {
        String id = o.optString("id"), kind = o.optString("kind"), cat = o.optString("cat"), name = o.optString("name").trim();
        long amount = o.optLong("amount"), at = o.optLong("at");
        int day = o.optInt("day");
        boolean want = kind.equals("want"), bill = kind.equals("bill");
        if (!id.matches("[a-z0-9]{4,40}") || !kind.matches("bill|limit|extra|want") || !cat.matches("[a-z]{2,12}") || at <= 0) return false;
        if (want ? amount != 0 : amount <= 0 || amount > MAX) return false;
        if (bill ? day < 1 || day > 28 : day != 0) return false;
        if ((want || bill) && name.isEmpty()) return false;
        ContentValues v = new ContentValues();
        v.put("id", id);
        v.put("kind", kind);
        v.put("name", name.length() > 60 ? name.substring(0, 60) : name);
        v.put("cat", cat);
        v.put("amount", amount);
        v.put("day", day);
        v.put("at", at);
        return getWritableDatabase().insertWithOnConflict("things", null, v, SQLiteDatabase.CONFLICT_REPLACE) != -1;
    }

    synchronized void unthing(String id) { getWritableDatabase().delete("things", "id=?", new String[]{id}); }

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
        JSONObject budgets = o.optJSONObject("budgets"), settings = o.optJSONObject("settings");
        JSONArray things = o.optJSONArray("things");
        if (!"masrofy".equals(o.optString("app")) || items == null) return -1;
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int i = 0; i < items.length(); i++) {
                JSONObject row = items.optJSONObject(i);
                if (row == null || !save(row)) return -1;
            }
            for (int i = 0; things != null && i < things.length(); i++) {
                JSONObject row = things.optJSONObject(i);
                if (row == null || !thing(row)) return -1;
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
        // On a new phone the month also starts on its old day.
        if (settings != null && !on("done", false)) {
            if (settings.optString("start").matches("[1-9]|1\\d|2[0-8]")) put("start", settings.optString("start"));
            if (settings.optString("sex").matches("[mf]")) put("sex", settings.optString("sex"));
        }
        return items.length();
    }

    static final class Bill { String id, name, cat; long amount, due; boolean paid; }

    /** All but the fixed expenses: free is what is left for daily life by plan, used is what went out of it. Same rules as in app.js. */
    static final class Month {
        long from, to, budget, spent, free, used;
        final List<Bill> bills = new ArrayList<>();

        /** The part of the money for daily life still left. */
        float left() { return budget <= 0 ? 1 : free <= 0 ? 0 : (free - used) / (float) free; }
    }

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
        long a = m.from = from.getTimeInMillis(), b = m.to = to.getTimeInMillis();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT COALESCE(SUM(amount),0) FROM items WHERE at>=? AND at<?", new String[]{"" + a, "" + b})) {
            c.moveToFirst();
            m.spent = c.getLong(0);
        }
        try (Cursor c = db.rawQuery("SELECT amount FROM budgets ORDER BY month<=? DESC, CASE WHEN month<=? THEN month END DESC, month LIMIT 1", new String[]{key, key})) {
            if (c.moveToFirst()) m.budget = c.getLong(0);
        }
        if (m.budget > 0) try (Cursor c = db.rawQuery("SELECT COALESCE(SUM(amount),0) FROM things WHERE kind='extra' AND at>=? AND at<?", new String[]{"" + a, "" + b})) {
            c.moveToFirst();
            m.budget += c.getLong(0);
        }
        m.free = m.budget;
        m.used = m.spent;
        try (Cursor c = db.rawQuery("SELECT id,name,cat,amount,day,at,(SELECT COUNT(*) FROM items WHERE bill=things.id AND at>=? AND at<?),"
                + "(SELECT COALESCE(SUM(MIN(amount,things.amount)),0) FROM items WHERE bill=things.id AND at>=? AND at<?) FROM things WHERE kind='bill'", new String[]{"" + a, "" + b, "" + a, "" + b})) {
            while (c.moveToNext()) {
                Bill x = new Bill();
                x.id = c.getString(0);
                x.name = c.getString(1);
                x.cat = c.getString(2);
                x.amount = c.getLong(3);
                x.paid = c.getInt(6) > 0;
                Calendar due = (Calendar) from.clone();
                if (c.getInt(4) < start) due.add(Calendar.MONTH, 1);
                due.set(Calendar.DAY_OF_MONTH, c.getInt(4));
                x.due = due.getTimeInMillis();
                // One added after its day has passed begins next month, unless it is paid in this one.
                due.add(Calendar.DAY_OF_MONTH, 1);
                if (!x.paid && c.getLong(5) >= due.getTimeInMillis()) continue;
                m.free -= x.amount;
                m.used -= c.getLong(7);
                m.bills.add(x);
            }
        }
        return m;
    }
}
