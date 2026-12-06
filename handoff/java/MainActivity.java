package ie.xtravision.dundalk;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.app.PendingIntent;
import android.provider.Settings;
import android.os.Build;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import android.content.SharedPreferences;
import android.net.Uri;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.WebChromeClient;
import android.view.Gravity;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Xtra-Vision Fire TV shell: a full-screen WebView that serves the bundled web build
 * from https://appassets.androidplatform.net/ (the page switches itself into TV mode
 * when it sees that host together with ?tv=1).
 */
public class MainActivity extends Activity {
    private static final String START_URL =
            "https://appassets.androidplatform.net/assets/www/index.html?tv=1";

    private static final String APP_HOST = "https://appassets.androidplatform.net/";

    private WebView web;
    private WebView overlay;
    private FrameLayout root;
    private LinearLayout overlayBox;

    // ---- live updates: web files pushed to the repo's live/ folder replace the bundled copy ----
    private static final String LIVE_BASE =
            "https://raw.githubusercontent.com/jayr999/Xtravision-firestick-/main/live/";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final AtomicBoolean started = new AtomicBoolean(false);
    private volatile boolean liveBusy = false;
    private long lastGone = 0;
    private final Runnable go = new Runnable() {
        @Override
        public void run() {
            if (!started.getAndSet(true)) {
                web.loadUrl(START_URL);
                web.requestFocus();
            }
        }
    };

    @SuppressLint({"SetJavaScriptEnabled"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        prepareLive();
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new LiveHandler())
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setBackgroundColor(Color.BLACK);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);

        configure(web);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternal(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                return openExternal(request.getUrl().toString());
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Out of memory on a small stick: reload instead of crashing the app.
                long now = System.currentTimeMillis();
                if (liveVersion() > 0 && now - lastGone < 90000) dropLive();
                lastGone = now;
                view.loadUrl(START_URL);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            /** The page talks to the shell with window.prompt('xv:<command>', value). */
            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
                if (message == null || !message.startsWith("xv:")) return false;
                String cmd = message.substring(3), res = "";
                try {
                    if (cmd.equals("stremio")) {
                        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(defaultValue));
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                        res = "ok";
                    } else if (cmd.equals("url")) {
                        openExternal(defaultValue);
                        res = "ok";
                    } else if (cmd.equals("quit")) {
                        finish();
                        res = "ok";
                    } else if (cmd.equals("liveinfo")) {
                        res = liveVersion() + "|" + (liveBusy ? "1" : "0");
                    } else if (cmd.equals("livegood")) {
                        getSharedPreferences("xvlive", MODE_PRIVATE).edit()
                                .putBoolean("booting", false).putInt("strikes", 0).apply();
                        res = "ok";
                    } else if (cmd.equals("liveupdate")) {
                        runUpdate(true);
                        res = "ok";
                    } else if (cmd.equals("livereset")) {
                        dropLive();
                        res = "ok";
                    } else if (cmd.equals("apkcheck")) {
                        apkCheck();
                        res = "ok";
                    } else if (cmd.equals("apkinstall")) {
                        apkInstall();
                        res = "ok";
                    } else if (cmd.equals("apkstate")) {
                        res = apkState;
                    }
                } catch (ActivityNotFoundException e) {
                    res = "";
                } catch (Exception e) {
                    res = "";
                }
                result.confirm(res);
                return true;
            }

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView w = showOverlay();
                WebView.WebViewTransport t = (WebView.WebViewTransport) resultMsg.obj;
                t.setWebView(w);
                resultMsg.sendToTarget();
                return true;
            }
        });

        root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.addJavascriptInterface(new Prefs(), "xvNativePrefs");
        setContentView(root);
        hideSystemUi();
        web.requestFocus();
        // Look for newer web files first (short wait), then open the shop; offline just opens it.
        web.loadData("<html><body style='background:#000;color:#F0C75C;font:28px sans-serif;"
                + "display:flex;align-items:center;justify-content:center;height:100vh;margin:0'>"
                + "Xtra-Vision</body></html>", "text/html", "utf-8");
        ui.postDelayed(go, 2500);
        runUpdate(false);
    }

    // ================= live update =================

    // ---- app update from the newest GitHub release -------------------------------------------------------------
    private static final String RELEASE_API = "https://api.github.com/repos/jayr999/Xtravision-firestick-/releases/latest";
    private volatile String apkState = "idle";
    private volatile String apkUrl = "";
    private BroadcastReceiver apkReceiver;

    private long installedTime() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
        } catch (Exception e) {
            return 0;
        }
    }

    private static long parseIso(String s) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date d = f.parse(s);
            return d == null ? 0 : d.getTime();
        } catch (Exception e) {
            return 0;
        }
    }

    /** Asks GitHub for the newest release and says whether it is newer than the installed build. */
    private void apkCheck() {
        if (apkState.startsWith("checking") || apkState.startsWith("downloading") || apkState.equals("installing")) return;
        apkState = "checking";
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    JSONObject rel = new JSONObject(new String(fetch(RELEASE_API, 8000, 12000), "UTF-8"));
                    org.json.JSONArray assets = rel.getJSONArray("assets");
                    String url = "";
                    long when = 0;
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject a = assets.getJSONObject(i);
                        if (a.getString("name").endsWith(".apk")) {
                            url = a.getString("browser_download_url");
                            when = parseIso(a.optString("updated_at", a.optString("created_at", "")));
                            break;
                        }
                    }
                    if (url.length() == 0) { apkState = "error:No app file on the latest release"; return; }
                    apkUrl = url;
                    // the release is built a minute or two before it is installed, so anything newer than the install time (plus a little slack) is an update
                    apkState = when > installedTime() + 20000 ? "available" : "none";
                } catch (Exception e) {
                    apkState = "error:Could not reach GitHub";
                }
            }
        }).start();
    }

    /** Downloads the release APK and hands it to the system installer; the app opens again once it has been replaced. */
    private void apkInstall() {
        if (apkUrl.length() == 0 || apkState.startsWith("downloading") || apkState.equals("installing")) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            apkState = "needperm";
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                apkState = "error:Allow installs from this app in the system settings";
            }
            return;
        }
        apkState = "downloading:0";
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File f = new File(getCacheDir(), "update.apk");
                    HttpURLConnection c = (HttpURLConnection) new URL(apkUrl).openConnection();
                    c.setConnectTimeout(10000);
                    c.setReadTimeout(30000);
                    c.setInstanceFollowRedirects(true);
                    if (c.getResponseCode() != 200) throw new Exception("http " + c.getResponseCode());
                    long total = c.getContentLength(), got = 0;
                    InputStream in = c.getInputStream();
                    FileOutputStream out = new FileOutputStream(f);
                    byte[] buf = new byte[65536];
                    int n, last = -1;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        got += n;
                        if (total > 0) {
                            int pct = (int) (got * 100 / total);
                            if (pct != last) { last = pct; apkState = "downloading:" + pct; }
                        }
                    }
                    out.close();
                    in.close();
                    commitInstall(f);
                } catch (Exception e) {
                    apkState = "error:Download failed";
                }
            }
        }).start();
    }

    private void commitInstall(File f) throws Exception {
        final String action = getPackageName() + ".APK_INSTALL_DONE";
        if (apkReceiver != null) { try { unregisterReceiver(apkReceiver); } catch (Exception e) { } }
        apkReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context ctx, Intent in) {
                int st = in.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
                if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    Intent confirm = (Intent) in.getParcelableExtra(Intent.EXTRA_INTENT);
                    if (confirm != null) {
                        confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(confirm);
                    }
                } else if (st == PackageInstaller.STATUS_SUCCESS) {
                    apkState = "done";
                } else {
                    apkState = "error:Install did not finish";
                }
            }
        };
        IntentFilter flt = new IntentFilter(action);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(apkReceiver, flt, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(apkReceiver, flt);
        getSharedPreferences("xvapk", MODE_PRIVATE).edit().putBoolean("relaunch", true).apply();
        PackageInstaller pi = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        int id = pi.createSession(sp);
        PackageInstaller.Session s = pi.openSession(id);
        InputStream in = new FileInputStream(f);
        OutputStream out = s.openWrite("xtravision.apk", 0, f.length());
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        s.fsync(out);
        in.close();
        out.close();
        apkState = "installing";
        Intent cb = new Intent(action).setPackage(getPackageName());
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        PendingIntent pend = PendingIntent.getBroadcast(this, id, cb, fl);
        s.commit(pend.getIntentSender());
        s.close();
    }

    private File liveDir() {
        return new File(getFilesDir(), "live");
    }

    private int liveVersion() {
        try {
            File f = new File(liveDir(), "manifest.json");
            if (!f.isFile()) return 0;
            return new JSONObject(new String(readAll(new FileInputStream(f)), "UTF-8")).getInt("v");
        } catch (Throwable t) {
            return 0;
        }
    }

    private static void wipe(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) wipe(k);
        f.delete();
    }

    /** Remember the bad version so it is not downloaded again, and go back to the bundled files. */
    private void dropLive() {
        int v = liveVersion();
        wipe(liveDir());
        getSharedPreferences("xvlive", MODE_PRIVATE).edit()
                .putInt("blocked", v).putBoolean("booting", false).putInt("strikes", 0).apply();
    }

    /** A new APK always starts from its own bundled files; three starts in a row that never reach the shop drop the live files. */
    private void prepareLive() {
        SharedPreferences lp = getSharedPreferences("xvlive", MODE_PRIVATE);
        long inst = 0;
        try {
            inst = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
        } catch (Exception e) { }
        if (lp.getLong("inst", 0) != inst) {
            wipe(liveDir());
            lp.edit().clear().putLong("inst", inst).apply();
        } else if (lp.getBoolean("booting", false)) {
            int s = lp.getInt("strikes", 0) + 1;
            if (s >= 3 && liveVersion() > 0) dropLive();
            else lp.edit().putInt("strikes", s).apply();
        }
        if (liveVersion() > 0) lp.edit().putBoolean("booting", true).apply();
    }

    private static String mime(String n) {
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    /** Serves /assets/www/<file> from the live folder when it has that file; otherwise the next handler (the bundled assets) answers. */
    private class LiveHandler implements WebViewAssetLoader.PathHandler {
        @Override
        public WebResourceResponse handle(String path) {
            try {
                if (!path.startsWith("www/")) return null;
                String n = path.substring(4);
                if (!n.matches("[A-Za-z0-9._-]+") || n.equals("manifest.json")) return null;
                File f = new File(liveDir(), n);
                if (!f.isFile()) return null;
                String m = mime(n);
                WebResourceResponse r = new WebResourceResponse(
                        m, m.startsWith("application/octet") ? null : "utf-8", new FileInputStream(f));
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                r.setResponseHeaders(h);
                return r;
            } catch (Throwable t) {
                return null;
            }
        }
    }

    private static byte[] readAll(InputStream in) throws Exception {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private static byte[] fetch(String url, int connectMs, int readMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(connectMs);
        c.setReadTimeout(readMs);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        if (c.getResponseCode() != 200) throw new Exception("http " + c.getResponseCode());
        return readAll(c.getInputStream());
    }

    private static String sha(byte[] b) throws Exception {
        byte[] d = MessageDigest.getInstance("SHA-256").digest(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : d) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    private void runUpdate(final boolean reloadAfter) {
        if (liveBusy) return;
        liveBusy = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                boolean changed = false;
                try {
                    changed = doUpdate();
                } catch (Throwable t) {
                    // offline, repo unreachable, bad file: keep whatever is already here
                }
                liveBusy = false;
                final boolean c = changed;
                ui.post(new Runnable() {
                    @Override
                    public void run() {
                        if (reloadAfter) {
                            if (c) web.loadUrl(START_URL);
                        } else {
                            ui.removeCallbacks(go);
                            go.run();
                        }
                    }
                });
            }
        }, "xv-live").start();
    }

    private boolean doUpdate() throws Exception {
        String stamp = "?t=" + System.currentTimeMillis();
        JSONObject m = new JSONObject(new String(fetch(LIVE_BASE + "manifest.json" + stamp, 2500, 3000), "UTF-8"));
        int v = m.getInt("v");
        SharedPreferences lp = getSharedPreferences("xvlive", MODE_PRIVATE);
        if (v == liveVersion() || v == lp.getInt("blocked", -1)) return false;
        JSONObject files = m.getJSONObject("files");
        File dir = liveDir();
        dir.mkdirs();
        List<String> need = new ArrayList<>();
        Iterator<String> it = files.keys();
        while (it.hasNext()) {
            String n = it.next();
            if (!n.matches("[A-Za-z0-9._-]+")) throw new Exception("bad name");
            File cur = new File(dir, n);
            if (!cur.isFile() || !sha(readAll(new FileInputStream(cur))).equals(files.getString(n))) need.add(n);
        }
        if (!need.isEmpty()) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    if (!started.get()) {
                        ui.removeCallbacks(go);
                        ui.postDelayed(go, 9000);
                    }
                }
            });
        }
        File stage = new File(dir, ".stage");
        wipe(stage);
        stage.mkdirs();
        for (String n : need) {
            byte[] b = fetch(LIVE_BASE + n + stamp, 4000, 15000);
            if (!sha(b).equals(files.getString(n))) throw new Exception("hash " + n);
            FileOutputStream o = new FileOutputStream(new File(stage, n));
            o.write(b);
            o.close();
        }
        for (String n : need) {
            File dst = new File(dir, n);
            dst.delete();
            if (!new File(stage, n).renameTo(dst)) throw new Exception("move " + n);
        }
        File[] have = dir.listFiles();
        if (have != null) for (File f : have) {
            if (f.isFile() && !f.getName().equals("manifest.json") && !files.has(f.getName())) f.delete();
        }
        wipe(stage);
        File tmp = new File(dir, "manifest.tmp");
        FileOutputStream o = new FileOutputStream(tmp);
        o.write(m.toString().getBytes("UTF-8"));
        o.close();
        File mf = new File(dir, "manifest.json");
        mf.delete();
        if (!tmp.renameTo(mf)) throw new Exception("manifest");
        lp.edit().remove("blocked").putBoolean("booting", true).apply();
        return true;
    }



    /** Accounts and picks live here, in the app's own storage, so an update or a cleared web cache never loses them. */
    private class Prefs {
        private SharedPreferences sp() {
            return getSharedPreferences("xvprefs", MODE_PRIVATE);
        }

        @JavascriptInterface
        public String get(String k) {
            return sp().getString(k, null);
        }

        @JavascriptInterface
        public boolean set(String k, String v) {
            return sp().edit().putString(k, v).commit();
        }

        @JavascriptInterface
        public void remove(String k) {
            sp().edit().remove(k).apply();
        }
    }

    @SuppressLint({"SetJavaScriptEnabled"})
    private void configure(WebView w) {
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);
    }

    /** Any page that is not part of the app opens on top of it; Back closes it and the app is exactly as it was. */
    private boolean openExternal(String url) {
        if (url == null || url.startsWith(APP_HOST)) return false;
        showOverlay().loadUrl(url);
        return true;
    }

    private boolean overlayUrl(String url) {
        if (url != null && url.startsWith(APP_HOST)) {
            closeOverlay();
            web.loadUrl(url);
            return true;
        }
        return false;
    }

    private WebView showOverlay() {
        closeOverlay();
        overlay = new WebView(this);
        overlay.setBackgroundColor(Color.WHITE);
        overlay.setFocusable(true);
        overlay.setFocusableInTouchMode(true);
        configure(overlay);
        overlay.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return overlayUrl(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return overlayUrl(request.getUrl().toString());
            }
        });
        overlay.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onCloseWindow(WebView window) {
                closeOverlay();
            }
        });
        // a clear way home that works with a remote, a mouse or a touch screen
        Button home = new Button(this);
        home.setText("\u2190  Back to Xtra-Vision");
        home.setAllCaps(false);
        home.setTextSize(20);
        home.setTextColor(Color.parseColor("#F0C75C"));
        home.setBackgroundColor(Color.parseColor("#14181F"));
        home.setFocusable(true);
        home.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                closeOverlay();
            }
        });
        overlayBox = new LinearLayout(this);
        overlayBox.setOrientation(LinearLayout.VERTICAL);
        overlayBox.addView(home, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, (int) (56 * getResources().getDisplayMetrics().density)));
        overlayBox.addView(overlay, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(overlayBox, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        overlay.requestFocus();
        return overlay;
    }

    private void closeOverlay() {
        if (overlay != null) {
            root.removeView(overlayBox);
            overlayBox.removeAllViews();
            overlay.destroy();
            overlay = null;
            overlayBox = null;
            web.requestFocus();
        }
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    /** Back button = the game's own Back/Esc (close panel / store menu). Hold Back to quit. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_DOWN) {
                if (overlay != null && event.getRepeatCount() == 0) {
                    if (overlay.canGoBack()) overlay.goBack(); else closeOverlay();
                } else if (event.getRepeatCount() == 0) {
                    web.evaluateJavascript(
                            "document.dispatchEvent(new KeyboardEvent('keydown',"
                                    + "{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))", null);
                } else if (event.getRepeatCount() >= 12) {
                    finish();
                }
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null);
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        closeOverlay();
        web.destroy();
        super.onDestroy();
    }
}
