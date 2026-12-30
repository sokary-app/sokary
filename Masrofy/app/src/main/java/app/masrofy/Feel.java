package app.masrofy;

import android.os.Build;
import android.view.HapticFeedbackConstants;
import android.view.View;

/**
 * The app's touch feedback, all of it. One meaning, one sensation:
 * pick a choice, tap to open or move, on / off a switch, done, no (refused), heavy (deleted, or the budget turned bad).
 * These are the phone's own effects, so they suit its motor and obey its touch-vibration setting.
 */
final class Feel {
    private Feel() { }

    static void play(View v, String kind) {
        if (Store.get(v.getContext()).on("feel", true)) v.performHapticFeedback(effect(kind));
    }

    private static int effect(String kind) {
        int sdk = Build.VERSION.SDK_INT;
        switch (kind) {
            case "pick": return HapticFeedbackConstants.CLOCK_TICK;
            case "on": return sdk >= 34 ? HapticFeedbackConstants.TOGGLE_ON : HapticFeedbackConstants.CONTEXT_CLICK;
            case "off": return sdk >= 34 ? HapticFeedbackConstants.TOGGLE_OFF : HapticFeedbackConstants.CLOCK_TICK;
            case "done": return sdk >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CONTEXT_CLICK;
            case "no": return sdk >= 30 ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS;
            case "heavy": return HapticFeedbackConstants.LONG_PRESS;
            default: return HapticFeedbackConstants.VIRTUAL_KEY;
        }
    }
}
