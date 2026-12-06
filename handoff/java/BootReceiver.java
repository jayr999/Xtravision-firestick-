package ie.xtravision.dundalk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** After the app has been updated in place, open it again (best effort: the system may refuse a background start). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent in) {
        try {
            if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(in.getAction())) return;
            if (!ctx.getSharedPreferences("xvapk", Context.MODE_PRIVATE).getBoolean("relaunch", false)) return;
            ctx.getSharedPreferences("xvapk", Context.MODE_PRIVATE).edit().putBoolean("relaunch", false).apply();
            Intent i = new Intent(ctx, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            ctx.startActivity(i);
        } catch (Exception e) {
            // nothing else to do: the user can open the app from the home screen
        }
    }
}
