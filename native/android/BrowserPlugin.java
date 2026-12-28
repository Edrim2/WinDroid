package br.com.edrim2.windroid;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Navegador nativo do WinDroid: um WebView Android de verdade, desenhado
 * exatamente na área do corpo da janela do app "Navegador".
 */
@CapacitorPlugin(name = "Browser")
public class BrowserPlugin extends Plugin {

    private WebView webView;
    private FrameLayout container;
    private float density = 1f;

    private void ensureView() {
        if (webView != null) return;
        density = getContext().getResources().getDisplayMetrics().density;
        ViewGroup root = getActivity().findViewById(android.R.id.content);

        webView = new WebView(getContext());
        webView.setBackgroundColor(Color.WHITE);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setAllowFileAccess(true);
        String ua = s.getUserAgentString();
        if (ua != null) {
            s.setUserAgentString(ua.replace("; wv", "") + " WinDroid/0.3");
        }
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                emitState();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                emitState();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                JSObject data = new JSObject();
                data.put("progress", newProgress);
                notifyListeners("progress", data);
            }

            @Override
            public void onReceivedTitle(WebView view, String title) {
                emitState();
            }
        });

        container = new FrameLayout(getContext());
        container.setBackgroundColor(Color.WHITE);
        container.addView(webView, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(0, 0);
        lp.leftMargin = 0;
        lp.topMargin = 0;
        container.setLayoutParams(lp);
        container.setVisibility(View.GONE);
        root.addView(container);
    }

    private void emitState() {
        if (webView == null) return;
        JSObject data = new JSObject();
        data.put("url", webView.getUrl() == null ? "" : webView.getUrl());
        data.put("title", webView.getTitle() == null ? "" : webView.getTitle());
        data.put("canGoBack", webView.canGoBack());
        data.put("canGoForward", webView.canGoForward());
        notifyListeners("state", data);
    }

    private void applyBounds(float x, float y, float w, float h, boolean visible) {
        if (container == null) return;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            Math.max(1, Math.round(w * density)),
            Math.max(1, Math.round(h * density))
        );
        lp.leftMargin = Math.round(x * density);
        lp.topMargin = Math.round(y * density);
        container.setLayoutParams(lp);
        container.setVisibility(visible ? View.VISIBLE : View.GONE);
        if (visible) container.bringToFront();
    }

    @PluginMethod
    public void open(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            ensureView();
            String url = call.getString("url", "");
            float x = call.getFloat("x", 0f);
            float y = call.getFloat("y", 0f);
            float w = call.getFloat("w", 300f);
            float h = call.getFloat("h", 300f);
            applyBounds(x, y, w, h, true);
            if (url != null && !url.isEmpty() && !url.equals(webView.getUrl())) {
                webView.loadUrl(url);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void setBounds(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (container == null) {
                call.resolve();
                return;
            }
            float x = call.getFloat("x", 0f);
            float y = call.getFloat("y", 0f);
            float w = call.getFloat("w", 300f);
            float h = call.getFloat("h", 300f);
            boolean visible = call.getBoolean("visible", true);
            applyBounds(x, y, w, h, visible);
            call.resolve();
        });
    }

    @PluginMethod
    public void navigate(final PluginCall call) {
        final String url = call.getString("url", "");
        getActivity().runOnUiThread(() -> {
            ensureView();
            if (url != null && !url.isEmpty()) webView.loadUrl(url);
            call.resolve();
        });
    }

    @PluginMethod
    public void goBack(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (webView != null && webView.canGoBack()) webView.goBack();
            call.resolve();
        });
    }

    @PluginMethod
    public void goForward(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (webView != null && webView.canGoForward()) webView.goForward();
            call.resolve();
        });
    }

    @PluginMethod
    public void reload(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (webView != null) webView.reload();
            call.resolve();
        });
    }

    @PluginMethod
    public void close(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (container != null) container.setVisibility(View.GONE);
            if (webView != null) webView.stopLoading();
            call.resolve();
        });
    }

    @PluginMethod
    public void getState(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject ret = new JSObject();
            if (webView == null) {
                ret.put("url", "");
                ret.put("title", "");
                ret.put("canGoBack", false);
                ret.put("canGoForward", false);
            } else {
                ret.put("url", webView.getUrl() == null ? "" : webView.getUrl());
                ret.put("title", webView.getTitle() == null ? "" : webView.getTitle());
                ret.put("canGoBack", webView.canGoBack());
                ret.put("canGoForward", webView.canGoForward());
            }
            call.resolve(ret);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (container != null) {
            container.setVisibility(View.GONE);
        }
        super.handleOnDestroy();
    }
}
