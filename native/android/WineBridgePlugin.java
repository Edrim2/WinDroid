package br.com.edrim2.windroid;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Environment;
import android.provider.Settings;
import android.os.Build;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;

/**
 * Ponte nativa entre o shell WinDroid e um runtime Wine + Box64 instalado no Android
 * (Winlator / Mobox / runtime embutido futuro).
 *
 * Copie este arquivo para:
 *   android/app/src/main/java/br/com/edrim2/windroid/WineBridgePlugin.java
 * e registre em MainActivity.onCreate:
 *   this.registerPlugin(WineBridgePlugin.class);
 */
@CapacitorPlugin(name = "WineBridge")
public class WineBridgePlugin extends Plugin {

    private static final String[] KNOWN_LAUNCHERS = new String[] {
        "com.winlator",
        "com.winlator.cmod",
        "com.winlator.glibc",
        "com.mobox.runner",
        "com.windroid.runtime"
    };

    private static final String PREFIX_PATH = "/sdcard/windroid/prefix";

    private boolean isInstalled(String pkg) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().getPackageManager().getPackageInfo(
                    pkg, PackageManager.PackageInfoFlags.of(0));
            } else {
                getContext().getPackageManager().getPackageInfo(pkg, 0);
            }
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private ArrayList<String> detectLaunchers() {
        ArrayList<String> found = new ArrayList<>();
        for (String pkg : KNOWN_LAUNCHERS) {
            if (isInstalled(pkg)) found.add(pkg);
        }
        return found;
    }

    @PluginMethod
    public void getRuntime(PluginCall call) {
        ArrayList<String> launchers = detectLaunchers();
        JSObject ret = new JSObject();
        ret.put("available", !launchers.isEmpty());
        ret.put("platform", "android");
        ret.put("launchers", launchers);
        ret.put("prefixReady", new File(PREFIX_PATH).exists());
        ret.put("version", "0.1.0");
        ret.put(
            "details",
            launchers.isEmpty()
                ? "Nenhum runtime Wine/Box64 detectado. Instale o Winlator ou o pacote de runtime WinDroid."
                : "Runtime detectado: " + String.join(", ", launchers)
        );
        call.resolve(ret);
    }

    @PluginMethod
    public void launchExecutable(PluginCall call) {
        String path = call.getString("path");
        String args = call.getString("args", "");
        String preferred = call.getString("launcherPackage", "com.winlator");
        String activity = call.getString("launcherActivity", "");

        if (path == null || path.isEmpty()) {
            call.reject("Caminho do executável não informado");
            return;
        }

        ArrayList<String> launchers = detectLaunchers();
        String targetPackage = launchers.contains(preferred)
            ? preferred
            : (launchers.isEmpty() ? preferred : launchers.get(0));

        try {
            Intent intent;
            if (!activity.isEmpty()) {
                intent = new Intent();
                intent.setComponent(new ComponentName(targetPackage, activity));
            } else {
                intent = new Intent(Intent.ACTION_VIEW);
                intent.setPackage(targetPackage);
            }

            Uri uri;
            if (path.startsWith("content://") || path.startsWith("file://")) {
                uri = Uri.parse(path);
            } else {
                File file = new File(path);
                uri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    file
                );
            }

            intent.setDataAndType(uri, "application/octet-stream");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (!args.isEmpty()) intent.putExtra("args", args);

            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("launched", true);
            ret.put("message", "Solicitação enviada ao runtime " + targetPackage);
            call.resolve(ret);
        } catch (ActivityNotFoundException | IllegalArgumentException ex) {
            JSObject ret = new JSObject();
            ret.put("launched", false);
            ret.put(
                "message",
                "Runtime " + targetPackage + " não aceitou o arquivo (" + ex.getMessage() + "). " +
                "Verifique o pacote/atividade em Configurações > Runtime Wine."
            );
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void openLauncherSettings(PluginCall call) {
        ArrayList<String> launchers = detectLaunchers();
        if (launchers.isEmpty()) {
            call.reject("Nenhum runtime instalado");
            return;
        }
        Intent intent = getContext().getPackageManager()
            .getLaunchIntentForPackage(launchers.get(0));
        if (intent == null) {
            call.reject("Não foi possível abrir o runtime");
            return;
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void requestStorageAccess(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                && !Environment.isExternalStorageManager()) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                Uri.parse("package:" + getContext().getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void openRuntimeInstaller(PluginCall call) {
        Intent intent = new Intent(
            Intent.ACTION_VIEW,
            Uri.parse("https://github.com/brundev/Winlator/releases")
        );
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException ex) {
            call.reject("Nenhum navegador disponível");
        }
    }
}
