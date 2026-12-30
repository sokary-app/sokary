package app.masrofy;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Matrix;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;

/** The coin of coin.js on a round button: what is left of it is what is left of the money. */
final class Coin extends Drawable {
    private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path body = new Path();
    private final String mood;
    private final float cut;
    private final boolean full, low, tiny;

    Coin(float left, String mood) {
        this.mood = mood;
        float p = Math.max(.2f, left);
        full = left >= .985f;
        low = p < .38f;
        tiny = p < .26f;
        double a = 0, b = Math.PI;
        for (int i = 0; i < 30; i++) {
            double t = (a + b) / 2;
            if ((t - Math.sin(t) * Math.cos(t)) / Math.PI < p) a = t; else b = t;
        }
        cut = full ? 0 : (float) (100 + 88 * Math.cos(a));
        body.addCircle(100, 100, 88, Path.Direction.CW);
        if (full) return;
        Path teeth = new Path();
        teeth.addRect(-40, -60, 240, cut - 6, Path.Direction.CW);
        for (int i = 0; i < 8; i++) {
            Path one = new Path();
            one.addCircle(-5 + i * 30, cut - 9 + (i % 2 == 0 ? -3 : 4), i % 3 == 0 ? 20 : 18, Path.Direction.CW);
            teeth.op(one, Path.Op.UNION);
        }
        Matrix turn = new Matrix();
        turn.setRotate(-7, 100, 100);
        teeth.transform(turn);
        body.op(teeth, Path.Op.DIFFERENCE);
    }

    private Paint fill(int color) {
        ink.setStyle(Paint.Style.FILL);
        ink.setPathEffect(null);
        ink.setColor(color);
        return ink;
    }

    private Paint line(int color, float width) {
        fill(color).setStyle(Paint.Style.STROKE);
        ink.setStrokeWidth(width);
        ink.setStrokeCap(Paint.Cap.ROUND);
        return ink;
    }

    @Override public void draw(Canvas c) {
        c.save();
        c.translate(getBounds().left, getBounds().top);
        c.scale(getBounds().width() / 200f, getBounds().height() / 200f);
        c.drawCircle(100, 100, 98, fill(0xFFFFFFFF));
        c.drawCircle(100, 100, 91, fill(mood.equals("over") ? 0xFFC92A4C : mood.equals("care") ? 0xFFE8641B : 0xFF4B3BD6));
        c.scale(.84f, .84f, 100, 100);
        if (!full) {
            line(0x99FFFFFF, 4).setPathEffect(new DashPathEffect(new float[]{4, 11}, 0));
            c.drawCircle(100, 100, 86, ink);
        }
        c.save();
        c.clipPath(body);
        c.drawCircle(100, 100, 88, fill(0xFFF5A800));
        c.drawCircle(100, 96, 84, fill(0xFFFFCF33));
        c.drawCircle(100, 98, 71, line(0xFFF5A800, 5));
        c.restore();
        face(c);
        c.restore();
    }

    private void face(Canvas c) {
        boolean ok = mood.equals("ok");
        c.translate(100, low ? cut + 17 : Math.max(100, cut + 33));
        float k = low ? tiny ? .78f : .92f : 1.25f;
        c.scale(k, k);
        for (int d = -1; d <= 1; d += 2) {
            c.drawOval(d * 42 - 8, 10.5f, d * 42 + 8, 23.5f, fill(0xBFFF7B72));
            c.drawCircle(d * 23, 0, 12.5f, fill(0xFFFFFFFF));
            c.drawCircle(d * 21, ok ? 1 : 3, 7.2f, fill(0xFF4A2A00));
            c.drawCircle(d * 21 + 2.5f, ok ? -2 : 0, 2.5f, fill(0xFFFFFFFF));
        }
        Path mouth = new Path();
        if (ok) {
            mouth.moveTo(-13, 15);
            mouth.lineTo(13, 15);
            mouth.cubicTo(13, 26, 7, 31, 0, 31);
            mouth.cubicTo(-7, 31, -13, 26, -13, 15);
            c.drawPath(mouth, fill(0xFF7A1F16));
            return;
        }
        boolean over = mood.equals("over");
        if (over) { mouth.moveTo(-11, 28); mouth.cubicTo(-7, 19, 7, 19, 11, 28); } else { mouth.moveTo(-9, 23); mouth.lineTo(9, 23); }
        for (int d = -1; d <= 1; d += 2) {
            mouth.moveTo(d * (over ? 34 : 32), over ? -15 : -17);
            mouth.lineTo(d * 18, over ? -22 : -20);
        }
        c.drawPath(mouth, line(0xFF4A2A00, 4.5f));
    }

    @Override public void setAlpha(int alpha) { }
    @Override public void setColorFilter(ColorFilter filter) { }
    @SuppressWarnings("deprecation") @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
