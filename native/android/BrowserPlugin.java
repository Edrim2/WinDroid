package br.com.edrim2.windroid;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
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

/** Navegador nativo do WinDroid: WebView Android posicionado na área da janela. */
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
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);
        s.setGeolocationEnabled(true);
        // Mantém um User-Agent padrão do Chrome: Google/YouTube recusam UAs modificados.
        String ua = s.getUserAgentString();
        if (ua != null && !ua.contains("Chrome/")) {
            s.setUserAgentString("Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 "
                    + "(KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36");
        }
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if (scheme == null) return false;
                if (!scheme.equals("http") && !scheme.equals("https") && !scheme.equals("about")) {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW, uri);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getContext().startActivity(i);
                        return true;
                    } catch (Exception ignored) {
                        return true;
                    }
                }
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

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (!request.isForMainFrame()) return;
                String url = request.getUrl().toString();
                String html = "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'>"
                        + "<style>body{font-family:system-ui,sans-serif;background:#f5f5f5;color:#222;padding:32px;text-align:center}"
                        + "h2{margin:10px 0}p{color:#666;font-size:14px}button{background:#0078d4;color:#fff;border:0;padding:10px 18px;border-radius:2px;font-size:14px}</style></head>"
                        + "<body><h2>Não foi possível carregar esta página</h2>"
                        + "<p>Verifique sua conexão ou tente novamente.<br>" + escape(url) + "</p>"
                        + "<button onclick='location.reload()'>Tentar novamente</button></body></html>";
                view.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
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

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                WebView popup = new WebView(getContext());
                popup.getSettings().setJavaScriptEnabled(true);
                popup.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                        webView.loadUrl(req.getUrl().toString());
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, length) -> {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            } catch (Exception ignored) {}
        });

        container = new FrameLayout(getContext());
        container.setBackgroundColor(Color.WHITE);
        container.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(0, 0);
        container.setLayoutParams(lp);
        container.setVisibility(View.GONE);
        root.addView(container);
    }

    private static String escape(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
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
            applyBounds(
                    call.getFloat("x", 0f),
                    call.getFloat("y", 0f),
                    call.getFloat("w", 300f),
                    call.getFloat("h", 300f),
                    call.getBoolean("visible", true)
            );
            call.resolve();
        });
    }

    @PluginMethod
    public void navigate(final PluginCall call) {
        final String url = call.getString("url", "");
        getActivity().runOnUiThread(() -> {
            ensureView();
            if (url != null && !url.isEmpty()) {
                webView.stopLoading();
                webView.loadUrl(url);
            }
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
    public void openExternal(final PluginCall call) {
        String url = call.getString("url", "");
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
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
        if (container != null) container.setVisibility(View.GONE);
        super.handleOnDestroy();
    }
}
