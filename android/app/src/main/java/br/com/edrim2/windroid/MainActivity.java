package br.com.edrim2.windroid;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        registerPlugin(WineBridgePlugin.class);
        registerPlugin(BrowserPlugin.class);
        registerPlugin(SystemBridgePlugin.class);
    }
}
