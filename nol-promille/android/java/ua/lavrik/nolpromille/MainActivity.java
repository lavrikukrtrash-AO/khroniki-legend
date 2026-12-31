package ua.lavrik.nolpromille;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** «Ноль промилле»: одно окно на весь экран, внутри игра из assets/index.html. */
public class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/index.html";
    private FrameLayout root;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xFF08040F);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener(this::fit);
        openGame();
        hideBars();
    }

    /** Отступаем от выреза камеры, а когда открыта клавиатура, поднимаемся над ней. */
    @SuppressWarnings("deprecation")
    private WindowInsets fit(View v, WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = in.getInsets(WindowInsets.Type.displayCutout()), k = in.getInsets(WindowInsets.Type.ime());
            v.setPadding(c.left, c.top, c.right, Math.max(c.bottom, k.bottom));
        } else {
            int l = 0, t = 0, r = 0, b = 0, k = in.getSystemWindowInsetBottom();
            if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) {
                l = in.getDisplayCutout().getSafeInsetLeft();
                t = in.getDisplayCutout().getSafeInsetTop();
                r = in.getDisplayCutout().getSafeInsetRight();
                b = in.getDisplayCutout().getSafeInsetBottom();
            }
            v.setPadding(l, t, r, k > in.getStableInsetBottom() ? k : b);
        }
        return in;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openGame() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF08040F);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true); // долгое нажатие нужно самой игре
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // здесь лежат сохранения
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(PAGE);
        web.requestFocus();
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            return !PAGE.equals(q.getUrl().toString());
        }

        /** Системе не хватило памяти: открываем игру заново, она продолжит с сохранения. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v);
            v.destroy();
            openGame();
            return true;
        }
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** «Назад» закрывает окно в игре или открывает её меню; выходим только с титула. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : 0", r -> {
            if (!"1".equals(r)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
