package app.masrofy;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;

/** The house of house.js under its sky, on a round button. Its light and shutters follow the money left. */
final class House extends Drawable {
    private static final int[][] SKY = {
            {0xFF7FD0F5, 0xFFD9F3FF, 0xFF58B368, 0xFF2F8245}, {0xFFFF9D6B, 0xFFFFDF9E, 0xFF5A9A5C, 0xFF437F4A},
            {0xFF6A4FA3, 0xFFF08A8A, 0xFF3F6B5B, 0xFF2F5548}, {0xFF10153D, 0xFF2C3470, 0xFF1D3B41, 0xFF152C33}};
    private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path round = new Path();
    /** Same steps as stage() and shut() in house.js. */
    private final int stage;
    private final float shut;

    House(float left) {
        stage = left > .8f ? 0 : left > .45f ? 1 : left > 0 ? 2 : 3;
        shut = stage == 0 ? 0 : stage == 1 ? .08f + (.8f - left) * .74f : stage == 2 ? .34f + (.45f - left) * 1.02f : 1;
        round.addCircle(100, 100, 92, Path.Direction.CW);
    }

    private Paint fill(int color) {
        ink.setShader(null);
        ink.setStyle(Paint.Style.FILL);
        ink.setColor(color);
        return ink;
    }

    private static Path arch(float x, float half, float top, float bottom) {
        Path p = new Path();
        p.addArc(x - half, top, x + half, top + 2 * half, 180, 180);
        p.lineTo(x + half, bottom);
        p.lineTo(x - half, bottom);
        p.close();
        return p;
    }

    @Override public void draw(Canvas c) {
        int[] sky = SKY[stage];
        c.save();
        c.translate(getBounds().left, getBounds().top);
        c.scale(getBounds().width() / 200f, getBounds().height() / 200f);
        c.drawCircle(100, 100, 98, fill(0xFFFFFFFF));
        c.clipPath(round);
        fill(0xFFFFFFFF).setShader(new LinearGradient(0, 8, 0, 170, sky[0], sky[1], Shader.TileMode.CLAMP));
        c.drawRect(0, 0, 200, 200, ink);
        c.drawCircle(38, 62, 14, fill(stage == 0 ? 0xFFFFE14D : 0xFFFFF1B8));
        if (stage > 1) c.drawCircle(45, 57, 12, fill(sky[0]));
        c.drawOval(-20, 142, 74, 190, fill(sky[2]));
        c.drawOval(126, 144, 220, 190, fill(sky[2]));
        c.drawRect(0, 160, 200, 200, fill(sky[3]));
        c.translate(26, 17);
        c.scale(.495f, .495f);
        house(c);
        c.restore();
    }

    private void house(Canvas c) {
        boolean night = stage == 3, dim = stage == 2;
        int edge = night ? 0xFF74769F : dim ? 0xFFDBA995 : 0xFFF3D8B8, roof = night ? 0xFF6D3352 : 0xFFD8432F;
        c.drawRect(222, 22, 252, 82, fill(night ? 0xFF552644 : 0xFFB53222));
        c.drawRoundRect(216, 16, 258, 29, 5, 5, fill(roof));
        c.drawRect(40, 92, 260, 292, fill(night ? 0xFF8D8FB8 : dim ? 0xFFF3CDBB : 0xFFFFF0DC));
        Path top = new Path();
        top.moveTo(20, 104);
        top.lineTo(62, 34);
        top.lineTo(238, 34);
        top.lineTo(280, 104);
        top.close();
        fill(roof).setStyle(Paint.Style.FILL_AND_STROKE);
        ink.setStrokeWidth(12);
        ink.setStrokeJoin(Paint.Join.ROUND);
        c.drawPath(top, ink);
        for (int x = 100; x <= 200; x += 100) {
            c.drawPath(arch(x, 38, 108, 196), fill(edge));
            c.save();
            c.clipPath(arch(x, 31, 115, 192));
            c.drawRect(x - 31, 110, x + 31, 192, fill(night ? 0xFF2B2F57 : 0xFFFFF6CF));
            if (!night) {
                // A little larger than on the big house, or the look is lost at this size.
                c.drawCircle(x, 156 + shut * 14, 19, fill(0xFF2A1A2E));
                c.drawCircle(x + 6, 149 + shut * 14, 6.5f, fill(0xFFFFFFFF));
            }
            c.drawRect(x - 31, 110, x + 31, 110 + 82 * shut, fill(night ? 0xFF2C5B68 : 0xFF1F8A7D));
            c.restore();
            c.drawRoundRect(x - 42, 192, x + 42, 202, 5, 5, fill(night ? 0x66FFFFFF : 0xFFFFFFFF));
        }
        c.drawPath(arch(150, 28, 218, 292), fill(night ? 0xFF33284D : 0xFF7A2B1C));
        if (!night) c.drawPath(arch(150, 22, 226, 292), fill(dim ? 0xFFA8452E : 0xFFFFCF57));
    }

    @Override public void setAlpha(int alpha) { }
    @Override public void setColorFilter(ColorFilter filter) { }
    @SuppressWarnings("deprecation") @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
