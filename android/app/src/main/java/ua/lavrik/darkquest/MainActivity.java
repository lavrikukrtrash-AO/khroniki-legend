package ua.lavrik.darkquest;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * «Мор и Ладан» — WebView host for the single-file game plus the DQNative bridge
 * for the cloud AI game master. The API key lives only in private SharedPreferences
 * (allowBackup=false), is sent only in the Authorization header to the chosen
 * provider and is never logged or returned to JavaScript.
 */
public class MainActivity extends AppCompatActivity {
    private static final String TAG = "DarkQuest";
    private static final String GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
    private static final String GEMINI_NATIVE = "https://generativelanguage.googleapis.com/v1beta";
    private static final String OR_URL = "https://openrouter.ai/api/v1/chat/completions";
    private static final String BACKUP_URL = "https://text.pollinations.ai/openai";
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        View root = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        createWeb();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (web == null) { finish(); return; }
                web.evaluateJavascript("(window.ZH_HOST&&window.ZH_HOST.back)?window.ZH_HOST.back():'exit'", value -> {
                    if (value != null && value.contains("exit")) finish();
                });
            }
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void createWeb() {
        web = findViewById(R.id.game);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.setBackgroundColor(0xFF07050A);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String u = req.getUrl().toString();
                return !(u.startsWith("file:///android_asset/") || u.startsWith("https://appassets"));
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.w(TAG, "render process gone; recreating");
                try { ((android.view.ViewGroup) view.getParent()).removeView(view); view.destroy(); } catch (Exception ignored) {}
                web = null;
                recreate();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(getApplicationContext()), "DQNative");
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void js(String script) {
        ui.post(() -> { if (web != null) web.evaluateJavascript(script, null); });
    }

    @Override protected void onPause() {
        if (web != null) web.evaluateJavascript("window.ZH_HOST&&window.ZH_HOST.pause&&window.ZH_HOST.pause()", null);
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.evaluateJavascript("window.ZH_HOST&&window.ZH_HOST.resume&&window.ZH_HOST.resume()", null); }
    }

    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    /** JavaScript bridge: key storage, connectivity and SSE streaming chat. */
    public class Bridge {
        private final SharedPreferences prefs;
        private final Context ctx;
        private final ExecutorService pool = Executors.newFixedThreadPool(2);
        private final Set<HttpURLConnection> live = Collections.synchronizedSet(new HashSet<>());

        Bridge(Context c) { ctx = c; prefs = c.getSharedPreferences("dq_keys", Context.MODE_PRIVATE); }

        private String clean(String p) { return p == null ? "custom" : p.replaceAll("[^a-z0-9_]", ""); }

        @JavascriptInterface public boolean hasKey(String preset) { if ("builtin".equals(preset)) return Embedded.key().length() > 0; if ("backup".equals(preset)) return true; return prefs.getString("k_" + clean(preset), "").length() > 0; }
        @JavascriptInterface public void setKey(String preset, String key) { prefs.edit().putString("k_" + clean(preset), key == null ? "" : key.trim()).apply(); }
        @JavascriptInterface public void clearKey(String preset) { prefs.edit().remove("k_" + clean(preset)).apply(); }

        @JavascriptInterface public boolean isOnline() {
            try {
                ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm == null) return true;
                if (Build.VERSION.SDK_INT >= 23) {
                    Network n = cm.getActiveNetwork();
                    if (n == null) return false;
                    NetworkCapabilities nc = cm.getNetworkCapabilities(n);
                    return nc != null && nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
                }
                return true;
            } catch (Exception e) { return true; }
        }

        @JavascriptInterface public void cancel() {
            synchronized (live) { for (HttpURLConnection c : live) { try { c.disconnect(); } catch (Exception ignored) {} } live.clear(); }
        }

        @JavascriptInterface public void chat(final String id, final String cfgJson, final String bodyJson) {
            pool.execute(() -> run(id, cfgJson, bodyJson));
        }

        private void emit(String id, String ev, String data) {
            js("window.DQ_llm&&window.DQ_llm(" + JSONObject.quote(id) + "," + JSONObject.quote(ev) + "," + JSONObject.quote(data == null ? "" : data) + ")");
        }

        private String scrub(String s, String key) {
            if (s == null) return "";
            if (key != null && key.length() > 3) s = s.replace(key, "***");
            s = s.replaceAll("(?i)(sk|xai|key)-[A-Za-z0-9_\\-]{8,}", "***").replaceAll("AIza[A-Za-z0-9_\\-]{20,}", "***").replaceAll("sk-or-[A-Za-z0-9_\\-]{8,}", "***");
            try { String ek = Embedded.key(); if (ek.length() > 3) s = s.replace(ek, "***"); } catch (Exception ignored) {}
            try { String eo = EmbeddedOr.key(); if (eo.length() > 3) s = s.replace(eo, "***"); } catch (Exception ignored) {}
            return s.length() > 300 ? s.substring(0, 300) : s;
        }

        private void run(String id, String cfgJson, String bodyJson) {
            String key = null;
            HttpURLConnection c = null;
            try {
                JSONObject cfg = new JSONObject(cfgJson);
                String preset = clean(cfg.optString("preset", "custom"));
                String url;
                if ("builtin".equals(preset)) { // embedded Gemini key: endpoint is fixed natively, JS cannot redirect the key
                    key = Embedded.key();
                    if (key.isEmpty()) { emit(id, "error", "NO_KEY"); return; }
                    String gm = cfg.optString("model", ""); if (!gm.matches("[a-z0-9][a-z0-9.\\-]{2,59}")) { emit(id, "error", "BAD_MODEL"); return; }
                    url = GEMINI_NATIVE + "/models/" + gm + ":streamGenerateContent?alt=sse"; // key goes in a header, never in the URL
                } else if ("orbuiltin".equals(preset)) { // embedded OpenRouter key for the explicit-scene model: endpoint fixed natively, JS cannot redirect the key
                    key = EmbeddedOr.key();
                    if (key.isEmpty()) { emit(id, "error", "NO_KEY"); return; }
                    url = OR_URL;
                } else if ("backup".equals(preset)) { // keyless public backup endpoint
                    key = null;
                    url = BACKUP_URL;
                } else {
                    key = prefs.getString("k_" + preset, "");
                    if (key.isEmpty()) { emit(id, "error", "NO_KEY"); return; }
                    String base = cfg.optString("base", "").trim().replaceAll("/+$", "");
                    boolean local = base.startsWith("http://127.0.0.1") || base.startsWith("http://localhost");
                    if (!base.startsWith("https://") && !local) { emit(id, "error", "BAD_URL"); return; }
                    url = base + "/chat/completions";
                }
                int timeout = Math.max(10000, Math.min(120000, cfg.optInt("timeout", 90000)));
                JSONObject body = new JSONObject(bodyJson);
                if (!"builtin".equals(preset)) body.put("stream", true);
                byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
                c = (HttpURLConnection) new URL(url).openConnection();
                live.add(c);
                c.setConnectTimeout(20000);
                c.setReadTimeout(timeout);
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(payload.length);
                c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                c.setRequestProperty("Accept", "text/event-stream, application/json");
                if (key != null && "builtin".equals(preset)) c.setRequestProperty("x-goog-api-key", key);
                else if (key != null && "orbuiltin".equals(preset)) { c.setRequestProperty("Authorization", "Bearer " + key); c.setRequestProperty("HTTP-Referer", "https://lavrik.ua/darkquest"); c.setRequestProperty("X-Title", "Mor i Ladan"); }
                else if (key != null) c.setRequestProperty("Authorization", "Bearer " + key);
                if ("anthropic".equals(preset)) c.setRequestProperty("x-api-key", key);
                if ("openrouter".equals(preset)) { c.setRequestProperty("HTTP-Referer", "https://lavrik.ua/darkquest"); c.setRequestProperty("X-Title", "Mor i Ladan"); }
                try (OutputStream os = c.getOutputStream()) { os.write(payload); }
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) {
                    InputStream es = c.getErrorStream();
                    String err = es == null ? "" : readAll(es);
                    String tag = "";
                    if (code == 429) { // classify quota errors so JS can tell a daily cap from a per-minute one
                        tag = err.contains("PerDay") ? "DAY " : (err.contains("PerMinute") ? "MIN " : "");
                        java.util.regex.Matcher rm = java.util.regex.Pattern.compile("\"retryDelay\"\\s*:\\s*\"(\\d+)").matcher(err);
                        if (rm.find()) tag += "retry=" + rm.group(1) + " ";
                    }
                    emit(id, "error", "HTTP " + code + " " + tag + scrub(err, key));
                    return;
                }
                String ctype = c.getContentType() == null ? "" : c.getContentType();
                InputStream in = c.getInputStream();
                if (ctype.contains("application/json")) {
                    JSONObject j = new JSONObject(readAll(in));
                    JSONArray ch = j.optJSONArray("choices");
                    String text = ch != null && ch.length() > 0 ? ch.getJSONObject(0).optJSONObject("message").optString("content", "") : "";
                    String fin0 = ch != null && ch.length() > 0 ? ch.getJSONObject(0).optString("finish_reason", "") : "";
                    if (fin0.matches("(?i).*(content_filter|safety|prohibit|blocklist|spii).*")) { emit(id, "error", "BLOCKED " + fin0); return; }
                    if (!text.isEmpty()) emit(id, "delta", text);
                    emit(id, "done", "");
                    return;
                }
                if ("builtin".equals(preset)) { // native Gemini SSE: candidates[0].content.parts[].text, finishReason, promptFeedback.blockReason
                    BufferedReader nb = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
                    StringBuilder np = new StringBuilder(); String nfr = ""; boolean nfin = false; long nlast = System.currentTimeMillis(); String nl;
                    while ((nl = nb.readLine()) != null) {
                        nl = nl.trim(); if (!nl.startsWith("data:")) continue;
                        String d = nl.substring(5).trim(); if (d.isEmpty() || d.equals("[DONE]")) continue;
                        try {
                            JSONObject j = new JSONObject(d);
                            JSONObject pf = j.optJSONObject("promptFeedback");
                            if (pf != null && pf.optString("blockReason", "").length() > 0) { emit(id, "error", "BLOCKED " + pf.optString("blockReason")); return; }
                            JSONArray cs = j.optJSONArray("candidates"); if (cs == null || cs.length() == 0) continue;
                            JSONObject cand = cs.getJSONObject(0);
                            String fr = cand.optString("finishReason", ""); if (fr.length() > 0) { nfin = true; nfr = fr; }
                            JSONObject cont = cand.optJSONObject("content"); JSONArray parts = cont == null ? null : cont.optJSONArray("parts");
                            if (parts != null) for (int i = 0; i < parts.length(); i++) { JSONObject p = parts.getJSONObject(i); if (p.optBoolean("thought", false)) continue; String t = p.optString("text", ""); if (t.length() > 0) np.append(t); }
                        } catch (Exception ignored) {}
                        long now = System.currentTimeMillis();
                        if (np.length() > 0 && now - nlast > 60) { emit(id, "delta", np.toString()); np.setLength(0); nlast = now; }
                    }
                    if (nfin && !nfr.equals("STOP") && !nfr.equals("MAX_TOKENS")) { emit(id, "error", "BLOCKED " + nfr); return; }
                    if (np.length() > 0) emit(id, "delta", np.toString());
                    if (!nfin) { emit(id, "error", "TRUNC поток оборван"); return; }
                    emit(id, "done", ""); return;
                }
                BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
                StringBuilder pending = new StringBuilder();
                boolean finished = false; String finishReason = "";
                long last = System.currentTimeMillis();
                String line;
                while ((line = br.readLine()) != null) {
                    line = line.trim();
                    if (!line.startsWith("data:")) continue;
                    String d = line.substring(5).trim();
                    if (d.equals("[DONE]")) { finished = true; break; }
                    try {
                        JSONObject j = new JSONObject(d);
                        JSONArray ch = j.optJSONArray("choices");
                        if (ch == null || ch.length() == 0) continue;
                        Object fr = ch.getJSONObject(0).opt("finish_reason");
                        if (fr instanceof String && ((String) fr).length() > 0) { finished = true; finishReason = (String) fr; }
                        JSONObject delta = ch.getJSONObject(0).optJSONObject("delta");
                        if (delta == null) continue;
                        Object ct = delta.opt("content");
                        if (ct instanceof String) pending.append((String) ct);
                    } catch (Exception ignored) {}
                    long now = System.currentTimeMillis();
                    if (pending.length() > 0 && now - last > 60) { emit(id, "delta", pending.toString()); pending.setLength(0); last = now; }
                }
                if (finishReason.matches("(?i).*(content_filter|safety|prohibit|blocklist|spii|recitation).*")) { emit(id, "error", "BLOCKED " + finishReason); return; }
                if (pending.length() > 0) emit(id, "delta", pending.toString());
                if (!finished && "builtin".equals(preset)) { emit(id, "error", "TRUNC поток оборван"); return; }
                emit(id, "done", "");
            } catch (java.net.UnknownHostException e) {
                emit(id, "error", "NET нет связи с сервером");
            } catch (java.net.SocketTimeoutException e) {
                emit(id, "error", "NET таймаут");
            } catch (Exception e) {
                emit(id, "error", "NET " + scrub(e.getClass().getSimpleName() + ": " + e.getMessage(), key));
            } finally {
                if (c != null) { live.remove(c); try { c.disconnect(); } catch (Exception ignored) {} }
            }
        }

        private String readAll(InputStream in) throws java.io.IOException {
            BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(); char[] buf = new char[4096]; int n;
            while ((n = br.read(buf)) > 0 && sb.length() < 200000) sb.append(buf, 0, n);
            return sb.toString();
        }
    }
}
