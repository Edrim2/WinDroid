package br.com.edrim2.windroid;

import android.app.ActivityManager;
import android.bluetooth.BluetoothAdapter;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.StatFs;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

/** Informações reais do Android e atalhos para os painéis do sistema. */
@CapacitorPlugin(name = "SystemBridge")
public class SystemBridgePlugin extends Plugin {

    @PluginMethod
    public void getStatus(final PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();

        try {
            Intent battery = ctx.registerReceiver(null, new IntentFilterCompat());
            int level = battery != null ? battery.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
            int scale = battery != null ? battery.getIntExtra(BatteryManager.EXTRA_SCALE, 100) : 100;
            int pct = level >= 0 && scale > 0 ? Math.round(level * 100f / scale) : -1;
            int status = battery != null ? battery.getIntExtra(BatteryManager.EXTRA_STATUS, -1) : -1;
            ret.put("battery", pct);
            ret.put("charging", status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL);
        } catch (Exception ignored) {
            ret.put("battery", -1);
            ret.put("charging", false);
        }

        boolean wifi = false;
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
                wifi = nc != null && (nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                        || nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
            }
        } catch (Exception ignored) {}
        ret.put("wifi", wifi);

        boolean bluetooth = false;
        try {
            BluetoothAdapter ba = BluetoothAdapter.getDefaultAdapter();
            bluetooth = ba != null && ba.isEnabled();
        } catch (Exception ignored) {}
        ret.put("bluetooth", bluetooth);

        int airplane = 0;
        try {
            airplane = Settings.Global.getInt(ctx.getContentResolver(), Settings.Global.AIRPLANE_MODE_ON, 0);
        } catch (Exception ignored) {}
        ret.put("airplane", airplane != 0);

        int brightness = 50;
        try {
            brightness = Settings.System.getInt(ctx.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, 128) * 100 / 255;
        } catch (Exception ignored) {}
        ret.put("brightness", brightness);

        try {
            StatFs stat = new StatFs(android.os.Environment.getExternalStorageDirectory().getPath());
            long total = stat.getBlockCountLong() * stat.getBlockSizeLong();
            long free = stat.getAvailableBlocksLong() * stat.getBlockSizeLong();
            ret.put("storageTotal", total);
            ret.put("storageFree", free);
        } catch (Exception ignored) {
            ret.put("storageTotal", 0);
            ret.put("storageFree", 0);
        }

        ActivityManager am = (ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE);
        long memTotal = 0;
        long memAvail = 0;
        if (am != null) {
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            memTotal = mi.totalMem;
            memAvail = mi.availMem;
        }
        ret.put("memTotal", memTotal);
        ret.put("memAvailable", memAvail);

        JSArray apps = new JSArray();
        if (am != null) {
            try {
                PackageManager pm = ctx.getPackageManager();
                List<ActivityManager.RunningAppProcessInfo> procs = am.getRunningAppProcesses();
                if (procs != null) {
                    for (ActivityManager.RunningAppProcessInfo proc : procs) {
                        try {
                            ApplicationInfo ai = pm.getApplicationInfo(proc.processName, 0);
                            if ((ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0) continue;
                            int[] mems = am.getProcessMemoryInfo(new int[] { proc.pid })[0].getTotalPss();
                            long kb = mems.length > 0 ? mems[0] : 0;
                            JSObject app = new JSObject();
                            app.put("name", pm.getApplicationLabel(ai).toString());
                            app.put("package", proc.processName);
                            app.put("memoryMb", Math.round(kb / 1024.0));
                            apps.put(app);
                        } catch (Exception ignored) {}
                    }
                }
            } catch (Exception ignored) {}
        }
        ret.put("runningApps", apps);
        call.resolve(ret);
    }

    @PluginMethod
    public void openSystemSettings(final PluginCall call) {
        String panel = call.getString("panel", "settings");
        String action;
        switch (panel) {
            case "wifi": action = Settings.ACTION_WIFI_SETTINGS; break;
            case "bluetooth": action = Settings.ACTION_BLUETOOTH_SETTINGS; break;
            case "display": action = Settings.ACTION_DISPLAY_SETTINGS; break;
            case "sound": action = Settings.ACTION_SOUND_SETTINGS; break;
            case "battery": action = Settings.ACTION_POWER_USAGE_SUMMARY; break;
            case "airplane": action = Settings.ACTION_AIRPLANE_MODE_SETTINGS; break;
            case "apps": action = Settings.ACTION_APPLICATION_SETTINGS; break;
            case "storage": action = "android.settings.INTERNAL_STORAGE_SETTINGS"; break;
            case "developer": action = Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS; break;
            default: action = Settings.ACTION_SETTINGS; break;
        }
        try {
            Intent intent = new Intent(action);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir o painel: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openApp(final PluginCall call) {
        String pkg = call.getString("package", "");
        try {
            Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
            if (launch == null) {
                call.reject("Aplicativo não encontrado");
                return;
            }
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(launch);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void killApp(final PluginCall call) {
        String pkg = call.getString("package", "");
        ActivityManager am = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        try {
            if (am != null) am.killBackgroundProcesses(pkg);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    private static class IntentFilterCompat extends android.content.IntentFilter {
        IntentFilterCompat() {
            super(Intent.ACTION_BATTERY_CHANGED);
        }
    }
}
