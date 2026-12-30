package mx.polarissoundlab.selector;

import android.app.Activity;
import android.app.Dialog;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Message;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.JSObject;

import java.util.List;

/**
 * Discogs' own site, whole and untouched, with one bar of ours under it. The only thing read is the address.
 * Whatever Discogs asks (cookies, a check, a sign-in) is between the person and Discogs.
 */
class PolarisWeb extends Dialog {
    interface Done { void with(String link); }

    private final Done done;
    private final JSObject words;
    private final String start, image;
    private final Activity act;
    private WebView web;
    private Button add;
    private TextView note, name;
    private String link;
    private boolean told, failed;

    PolarisWeb(Activity a, String q, String image, JSObject words, Done done) {
        super(a, android.R.style.Theme_Material_Light_NoActionBar);
        act = a; this.image = image == null ? "" : image.replaceAll("[^A-Za-z0-9+/=]", ""); this.words = words; this.done = done;
        start = new Uri.Builder().scheme("https").authority("www.discogs.com").path("/search/").appendQueryParameter("q", q).appendQueryParameter("type", "release").appendQueryParameter("format_exact", "Vinyl").build().toString();
    }

    private String w(String k) { return words.getString(k, k); }
    private int dp(int n) { return Math.round(n * act.getResources().getDisplayMetrics().density); }

    /** {kind, address} when the page is a record of discogs.com */
    static String[] record(String url) {
        if (url == null) return null;
        Uri u = Uri.parse(url); String h = u.getHost();
        if (!"https".equals(u.getScheme()) || h == null || !(h.equalsIgnoreCase("discogs.com") || h.toLowerCase().endsWith(".discogs.com"))) return null;
        List<String> p = u.getPathSegments();
        for (int i = 0; i + 1 < p.size() && i <= 2; i++) {
            String k = p.get(i); if (!k.equals("release") && !k.equals("master")) continue;
            return p.get(i + 1).matches("\\d{1,9}(-.*)?") ? new String[]{k, "https://www.discogs.com/" + k + "/" + Uri.encode(p.get(i + 1))} : null;
        }
        return null;
    }

    private Button small(String sign, String say, Runnable r) {
        Button b = new Button(act, null, android.R.attr.borderlessButtonStyle); b.setText(sign); b.setTextSize(20); b.setTextColor(0xFF1C1C1E); b.setContentDescription(say); b.setMinWidth(dp(52)); b.setMinimumWidth(dp(52)); b.setOnClickListener((v) -> r.run()); return b;
    }

    @Override
    protected void onCreate(android.os.Bundle s) {
        super.onCreate(s); requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout box = new LinearLayout(act); box.setOrientation(LinearLayout.VERTICAL); box.setBackgroundColor(0xFFF2EFE6);
        LinearLayout top = new LinearLayout(act); top.setGravity(Gravity.CENTER_VERTICAL);
        name = new TextView(act); name.setText(image.isEmpty() ? "discogs.com" : "google.com"); name.setTypeface(Typeface.DEFAULT_BOLD); name.setTextSize(15); name.setTextColor(0xFF1C1C1E); name.setGravity(Gravity.CENTER);
        top.addView(small("\u2715", w("close"), this::cancel)); top.addView(small("\u2039", w("back"), () -> { if (web.canGoBack()) web.goBack(); })); top.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); top.addView(small("\u21bb", w("reload"), () -> { failed = false; String u = web.getUrl(); if (u == null || !u.startsWith("http")) open(); else web.reload(); }));
        web = new WebView(act); WebSettings st = web.getSettings(); st.setJavaScriptEnabled(true); st.setDomStorageEnabled(true); st.setSupportMultipleWindows(true); st.setAllowFileAccess(false); st.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { String k = String.valueOf(r.getUrl().getScheme()); return !(k.equals("https") || k.equals("http")); }
            @Override public void doUpdateVisitedHistory(WebView v, String u, boolean re) { look(u); }
            @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap f) { failed = false; look(u); }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) { failed = true; look(null); } }
        });
        web.setWebChromeClient(new WebChromeClient() { // a link that wants another window opens in this one
            @Override public boolean onCreateWindow(WebView v, boolean d, boolean u, Message m) { WebView t = new WebView(act); t.setWebViewClient(new WebViewClient() { @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest r) { web.loadUrl(r.getUrl().toString()); x.destroy(); return true; } }); ((WebView.WebViewTransport) m.obj).setWebView(t); m.sendToTarget(); return true; }
        });
        LinearLayout foot = new LinearLayout(act); foot.setOrientation(LinearLayout.VERTICAL); foot.setPadding(dp(16), dp(10), dp(16), dp(10));
        note = new TextView(act); note.setTextSize(15); note.setTextColor(0xFF1C1C1E); note.setGravity(Gravity.CENTER); note.setPadding(0, 0, 0, dp(8));
        add = new Button(act); add.setText(w("add")); add.setAllCaps(false); add.setTextSize(18); add.setTypeface(Typeface.DEFAULT_BOLD); add.setMinHeight(dp(56)); add.setStateListAnimator(null);
        add.setOnClickListener((v) -> { if (link != null) { told = true; String l = link; dismiss(); done.with(l); } });
        foot.addView(note); foot.addView(add);
        box.addView(top); box.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1)); box.addView(foot);
        setContentView(box, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewCompat.setOnApplyWindowInsetsListener(box, (v, i) -> { Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()); v.setPadding(b.left, b.top, b.right, b.bottom); return WindowInsetsCompat.CONSUMED; });
        setOnDismissListener((d) -> { web.stopLoading(); web.destroy(); if (!told) done.with(null); });
        look(null); open();
    }

    /** the search on Discogs or, with a photo, Google's own picture search: the page sends the photo the person chose, the way a browser's "search this image" does */
    private void open() {
        if (image.isEmpty()) { web.loadUrl(start); return; }
        String lang = java.util.Locale.getDefault().getLanguage().equals("es") ? "es" : "en";
        web.loadDataWithBaseURL(null, "<!doctype html><meta name=viewport content='width=device-width'><form id=f method=post enctype='multipart/form-data' action='https://lens.google.com/v3/upload?ep=ccm&s=&st=" + System.currentTimeMillis() + "&hl=" + lang + "'><input id=i type=file name=encoded_image hidden></form><script>const s=atob('" + image + "'),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);const t=new DataTransfer();t.items.add(new File([u],'record.jpg',{type:'image/jpeg'}));document.getElementById('i').files=t.files;document.getElementById('f').submit()</script>", "text/html", "utf-8", null);
    }

    private void look(String url) {
        String h = url == null ? null : Uri.parse(url).getHost(); if (h != null) name.setText(h.startsWith("www.") ? h.substring(4) : h); // always the real place
        String[] r = record(url); link = r != null && r[0].equals("release") && !failed ? r[1] : null;
        note.setText(w(failed ? "fail" : link != null ? "ready" : r != null ? "pick" : "idle"));
        add.setEnabled(link != null); add.setTextColor(link != null ? 0xFF1B0D06 : 0x80000000);
        GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(12)); g.setColor(link != null ? 0xFFFF4D1A : 0x14000000); add.setBackgroundTintList((ColorStateList) null); add.setBackground(g);
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
