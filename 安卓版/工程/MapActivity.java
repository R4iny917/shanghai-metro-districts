package cn.shmetro.familymap;

import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.io.IOException;

public final class MapActivity extends Activity {
    private static final String MAP = "https://appassets.androidplatform.net/assets/index.html";
    private WebView map;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xffecf3f6);
        map = new WebView(this);
        frame.addView(map);
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) applyInsets(frame);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        WebSettings settings = map.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setGeolocationEnabled(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        map.setOverScrollMode(View.OVER_SCROLL_NEVER);
        map.setBackgroundColor(0xffecf3f6);
        map.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request.isForMainFrame() && MAP.equals(request.getUrl().toString())) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        map.loadUrl(MAP);
    }

    private void applyInsets(FrameLayout frame) {
        getWindow().setDecorFitsSystemWindows(false);
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        getWindow().getInsetsController().setSystemBarsAppearance(light, light);
        frame.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(pad.left, pad.top, pad.right, pad.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    private void back() {
        map.evaluateJavascript("typeof appBack === 'function' && appBack()", result -> {
            if (!"true".equals(result) && !isFinishing()) moveTaskToBack(true);
        });
    }

    @Override public void onBackPressed() {
        back();
    }

    @Override protected void onDestroy() {
        ((FrameLayout)map.getParent()).removeView(map);
        map.destroy();
        super.onDestroy();
    }
}
