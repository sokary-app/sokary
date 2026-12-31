package app.masrofy;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;

/** The eyes of the house in house.js, on a round button. The sky behind them and their shutters follow the money left. */
final class Eyes extends Drawable {
    private static final int[][] SKY = {
            {0xFF7FD0F5, 0xFFD9F3FF}, {0xFFFF9D6B, 0xFFFFDF9E}, {0xFF6A4FA3, 0xFFF08A8A}, {0xFF10153D, 0xFF2C3470}};
    private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path round = new Path();
    /** Same steps as stage() and shut() in house.js. */
    private final int stage;
    private final float open;
    private float shut;

    Eyes(float left) {
        stage = left > .8f ? 0 : left > .45f ? 1 : left > 0 ? 2 : 3;
        open = shut = stage == 0 ? 0 : stage == 1 ? .08f + (.8f - left) * .74f : stage == 2 ? .34f + (.45f - left) * 1.02f : 1;
        round.addCircle(100, 100, 92, Path.Direction.CW);
    }

    /** 0 as the money has it, 1 closed. */
    void blink(float by) { shut = open + (1 - open) * by; invalidateSelf(); }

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
        for (int x = 62; x <= 138; x += 76) eye(c, x);
        c.restore();
    }

    private void eye(Canvas c, float x) {
        boolean night = stage == 3;
        c.drawPath(arch(x, 35, 48, 144), fill(night ? 0xFF74769F : stage == 2 ? 0xFFDBA995 : stage == 1 ? 0xFFFFF0DC : 0xFFFFFFFF));
        c.save();
        c.clipPath(arch(x, 28, 55, 140));
        c.drawRect(x - 28, 50, x + 28, 140, fill(night ? 0xFF2B2F57 : 0xFFFFF6CF));
        if (!night) {
            c.drawCircle(x, 104 + shut * 14, 19, fill(0xFF2A1A2E));
            c.drawCircle(x + 6, 97 + shut * 14, 6.5f, fill(0xFFFFFFFF));
        }
        // The shutter, with its slats.
        float end = 55 + 85 * shut;
        c.drawRect(x - 28, 50, x + 28, end, fill(night ? 0xFF2C5B68 : 0xFF1F8A7D));
        fill(night ? 0xFF214954 : 0xFF166E63);
        if (shut > 0) for (float y = end - 11; y > 55; y -= 11) c.drawRect(x - 28, y - 1.5f, x + 28, y + 1.5f, ink);
        c.restore();
        c.drawRoundRect(x - 37, 140, x + 37, 150, 5, 5, fill(night ? 0xFF8D8FB8 : 0xFFFFFFFF));
    }

    @Override public void setAlpha(int alpha) { }
    @Override public void setColorFilter(ColorFilter filter) { }
    @SuppressWarnings("deprecation") @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
