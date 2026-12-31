package app.masrofy;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;

/** The shopping bag of the launcher icon on a round button. The sky, what is in the bag and its eyelids follow the money left. */
final class Bag extends Drawable {
    private static final int[][] SKY = {
            {0xFF7FD0F5, 0xFFD9F3FF}, {0xFFFF9D6B, 0xFFFFDF9E}, {0xFF6A4FA3, 0xFFF08A8A}, {0xFF10153D, 0xFF2C3470}};
    private static final int DARK = 0xFF2A1A2E;
    private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path round = new Path(), body = new Path(), side = new Path(), bread = new Path();
    /** Same steps as stage() and shut() in house.js. */
    private final int stage;
    private final float open;
    private float lid;

    Bag(float left) {
        stage = left > .8f ? 0 : left > .45f ? 1 : left > 0 ? 2 : 3;
        open = lid = .72f * (stage == 0 ? 0 : stage == 1 ? .08f + (.8f - left) * .74f : stage == 2 ? .34f + (.45f - left) * 1.02f : 1);
        round.addCircle(100, 100, 92, Path.Direction.CW);
        body.moveTo(58, 70);
        body.lineTo(142, 70);
        body.quadTo(148, 70, 149, 76);
        body.lineTo(156, 148);
        body.quadTo(157, 158, 146, 158);
        body.lineTo(54, 158);
        body.quadTo(43, 158, 44, 148);
        body.lineTo(51, 76);
        body.quadTo(52, 70, 58, 70);
        body.close();
        side.moveTo(134, 60);
        side.lineTo(170, 60);
        side.lineTo(170, 160);
        side.lineTo(140, 160);
        side.close();
        bread.moveTo(112, 74);
        bread.quadTo(110, 40, 124, 36);
        bread.quadTo(137, 42, 130, 74);
        bread.close();
    }

    /** 0 as the money has it, 1 closed. */
    void blink(float by) { lid = open + (1 - open) * by; invalidateSelf(); }

    /** The same colour with the light off, once the money is gone. */
    private int lit(int c) {
        if (stage < 3) return c;
        float grey = .3f * Color.red(c) + .59f * Color.green(c) + .11f * Color.blue(c);
        return Color.rgb(Math.round((Color.red(c) * .8f + grey * .2f) * .72f), Math.round((Color.green(c) * .8f + grey * .2f) * .72f),
                Math.round((Color.blue(c) * .8f + grey * .2f) * .72f));
    }

    private Paint fill(int color) {
        ink.setShader(null);
        ink.setStyle(Paint.Style.FILL);
        ink.setColor(color);
        return ink;
    }

    private Paint line(int color, float width) {
        fill(color).setStyle(Paint.Style.STROKE);
        ink.setStrokeWidth(width);
        ink.setStrokeCap(Paint.Cap.ROUND);
        return ink;
    }

    private void curve(Canvas c, float x1, float y1, float x, float y, float x2, float y2) {
        Path p = new Path();
        p.moveTo(x1, y1);
        p.quadTo(x, y, x2, y2);
        c.drawPath(p, ink);
    }

    @Override public void draw(Canvas c) {
        c.save();
        c.translate(getBounds().left, getBounds().top);
        c.scale(getBounds().width() / 200f, getBounds().height() / 200f);
        c.drawCircle(100, 100, 98, fill(0xFFFFFFFF));
        c.clipPath(round);
        fill(0xFFFFFFFF).setShader(new LinearGradient(0, 0, 0, 170, SKY[stage][0], SKY[stage][1], Shader.TileMode.CLAMP));
        c.drawRect(0, 0, 200, 200, ink);

        line(lit(0xFFFFF0DC), 10);
        c.drawArc(new RectF(76, 36, 124, 84), 180, 180, false, ink);
        c.drawLine(76, 60, 76, 76, ink);
        c.drawLine(124, 60, 124, 76, ink);
        if (stage < 2) {
            c.drawPath(bread, fill(0xFFE0A052));
            line(0xFFB9772F, 4);
            c.drawLine(115, 52, 127, 47, ink);
            c.drawLine(114, 63, 128, 58, ink);
        }
        if (stage == 0) {
            line(0xFF58B368, 7);
            curve(c, 76, 74, 70, 56, 62, 52);
            curve(c, 80, 74, 80, 54, 77, 46);
            curve(c, 84, 74, 88, 58, 94, 54);
        }
        c.drawPath(body, fill(lit(0xFFFFCF57)));
        c.save();
        c.clipPath(body);
        c.drawPath(side, fill(lit(0xFFEFB63A)));
        c.restore();

        for (int x = 79; x <= 121; x += 42) eye(c, x);
        line(DARK, 5);
        curve(c, 90, 138, 100, 138 + new float[]{12, 7, 0, 2}[stage], 110, 138);
        if (stage == 3) {
            line(0xFFFFFFFF, 5);
            c.drawLines(new float[]{146, 50, 159, 50, 159, 50, 146, 65, 146, 65, 159, 65}, ink);
            ink.setStrokeWidth(4);
            c.drawLines(new float[]{137, 30, 146, 30, 146, 30, 137, 40, 137, 40, 146, 40}, ink);
        }
        c.restore();
    }

    private void eye(Canvas c, float x) {
        if (stage == 3) {
            line(DARK, 5);
            curve(c, x - 17, 108, x, 127, x + 17, 108);
            return;
        }
        float down = open * 5.5f;
        Path whole = new Path();
        whole.addCircle(x, 108, 17, Path.Direction.CW);
        c.save();
        c.clipPath(whole);
        c.drawCircle(x, 108, 18, fill(0xFFFFFFFF));
        c.drawCircle(x, 110 + down, 10, fill(DARK));
        c.drawCircle(x + 3.4f, 105 + down, 3.4f, fill(0xFFFFFFFF));
        c.drawRect(x - 18, 90, x + 18, 91 + 34 * lid, fill(0xFFD8432F));
        c.restore();
    }

    @Override public void setAlpha(int alpha) { }
    @Override public void setColorFilter(ColorFilter filter) { }
    @SuppressWarnings("deprecation") @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
