package mx.polarissoundlab.selector;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.barcode.BarcodeScanner;
import com.google.mlkit.vision.barcode.BarcodeScannerOptions;
import com.google.mlkit.vision.barcode.BarcodeScanning;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Reads a camera frame with Google's ML Kit, on the phone: the words on a sleeve or a centre label, and retail barcodes.
 * Coordinates come back from 0 to 1, top-left origin.
 */
@CapacitorPlugin(name = "PolarisVision")
public class PolarisVisionPlugin extends Plugin {
    private TextRecognizer text;
    private BarcodeScanner codes;

    @Override
    public void load() {
        text = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        codes = BarcodeScanning.getClient(new BarcodeScannerOptions.Builder()
                .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E)
                .build());
    }

    @PluginMethod
    public void available(PluginCall call) {
        JSObject r = new JSObject();
        r.put("text", true);
        r.put("codes", true);
        r.put("engine", "mlkit");
        r.put("live", false);
        r.put("print", true);
        r.put("web", true); r.put("lens", true);
        try { r.put("build", String.valueOf(androidx.core.content.pm.PackageInfoCompat.getLongVersionCode(getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0)))); } catch (Exception e) { r.put("build", ""); }
        call.resolve(r);
    }

    @PluginMethod
    public void analyze(PluginCall call) {
        String b64 = call.getString("image");
        if (b64 == null || b64.isEmpty()) { call.reject("no image"); return; }
        int comma = b64.indexOf(',');
        if (b64.startsWith("data:") && comma > 0) b64 = b64.substring(comma + 1);
        final boolean wantText = call.getBoolean("text", true);
        final boolean wantCodes = call.getBoolean("codes", true);
        final Bitmap bmp;
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Exception e) { call.reject("bad image"); return; }
        if (bmp == null) { call.reject("bad image"); return; }
        final float W = bmp.getWidth(), H = bmp.getHeight();
        InputImage img = InputImage.fromBitmap(bmp, 0);
        final Task<Text> tt = wantText ? text.process(img) : Tasks.forResult((Text) null);
        final Task<List<Barcode>> tc = wantCodes ? codes.process(img) : Tasks.forResult((List<Barcode>) null);
        Tasks.whenAllComplete(tt, tc).addOnCompleteListener(done -> {
            JSArray lines = new JSArray(), found = new JSArray();
            try {
                if (tt.isSuccessful() && tt.getResult() != null) {
                    for (Text.TextBlock b : tt.getResult().getTextBlocks()) {
                        for (Text.Line l : b.getLines()) {
                            Rect r = l.getBoundingBox();
                            if (r == null) continue;
                            JSObject o = new JSObject();
                            o.put("text", l.getText());
                            o.put("conf", (double) l.getConfidence());
                            o.put("x", r.left / W); o.put("y", r.top / H);
                            o.put("w", r.width() / W); o.put("h", r.height() / H);
                            lines.put(o);
                        }
                    }
                }
                if (tc.isSuccessful() && tc.getResult() != null) {
                    for (Barcode c : tc.getResult()) {
                        String v = c.getRawValue();
                        if (v == null) continue;
                        String f;
                        switch (c.getFormat()) {
                            case Barcode.FORMAT_EAN_13: f = "ean_13"; break;
                            case Barcode.FORMAT_EAN_8: f = "ean_8"; break;
                            case Barcode.FORMAT_UPC_A: f = "upc_a"; break;
                            case Barcode.FORMAT_UPC_E: f = "upc_e"; break;
                            default: f = "other";
                        }
                        JSObject o = new JSObject();
                        o.put("value", v); o.put("format", f);
                        found.put(o);
                    }
                }
            } catch (Exception e) { /* a bad frame: answer with what we have */ }
            JSObject out = new JSObject();
            out.put("lines", lines); out.put("codes", found);
            out.put("width", (int) W); out.put("height", (int) H);
            call.resolve(out);
            bmp.recycle();
        });
    }

    /** what was copied: a record's link */
    @PluginMethod
    public void clipRead(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            JSObject r = new JSObject();
            String t = "";
            try {
                ClipboardManager m = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
                ClipData c = m == null ? null : m.getPrimaryClip();
                if (c != null && c.getItemCount() > 0) { CharSequence s = c.getItemAt(0).coerceToText(getContext()); if (s != null) t = s.toString(); }
            } catch (Exception e) { t = ""; }
            r.put("text", t);
            call.resolve(r);
        });
    }

    /** is there text to read? Answers without reading it */
    @PluginMethod
    public void clipLink(PluginCall call) {
        ClipboardManager m = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        ClipDescription d = m == null || !m.hasPrimaryClip() ? null : m.getPrimaryClipDescription();
        JSObject r = new JSObject();
        r.put("link", d != null && (d.hasMimeType("text/*") || d.hasMimeType(ClipDescription.MIMETYPE_TEXT_URILIST)));
        call.resolve(r);
    }

    /** the collection, in a file of its own: the web view's storage can be emptied, this one can't */
    private static final ExecutorService crateLine = Executors.newSingleThreadExecutor();

    private static byte[] readFile(File f) throws IOException {
        try (FileInputStream in = new FileInputStream(f)) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toByteArray();
        }
    }

    /** whole or not at all: it's written aside and then takes the place of the old one */
    private static void writeFile(File f, byte[] b) throws IOException {
        File t = new File(f.getPath() + ".new");
        try (FileOutputStream out = new FileOutputStream(t)) { out.write(b); out.getFD().sync(); }
        if (!t.renameTo(f)) throw new IOException("rename");
    }

    @PluginMethod
    public void crateSave(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.isEmpty()) { call.reject("empty"); return; }
        boolean first = Boolean.TRUE.equals(call.getBoolean("first", false));
        crateLine.execute(() -> {
            try {
                File d = getContext().getFilesDir(), f = new File(d, "crate.json"), old = new File(d, "crate-before.json");
                byte[] now = text.getBytes(StandardCharsets.UTF_8);
                if (first && f.exists()) { // what was there before this session, whole or damaged, stays in a file aside
                    byte[] had = readFile(f);
                    if (!java.util.Arrays.equals(had, now)) writeFile(new File(d, "crate-session.json"), had);
                }
                // one copy from another day stays, in case today's is the one with the mistake
                if (f.exists() && (!old.exists() || System.currentTimeMillis() - old.lastModified() > 72000000L)) {
                    byte[] was = readFile(f);
                    try { new org.json.JSONObject(new String(was, StandardCharsets.UTF_8)); writeFile(old, was); } catch (org.json.JSONException broken) { /* a damaged file never takes the place of a good one */ }
                }
                writeFile(f, now);
                JSObject r = new JSObject();
                r.put("ok", true);
                call.resolve(r);
            } catch (Exception e) { call.reject("write"); }
        });
    }

    @PluginMethod
    public void crateLoad(PluginCall call) {
        crateLine.execute(() -> {
            JSObject r = new JSObject();
            File d = getContext().getFilesDir(), f = new File(d, "crate.json"), old = new File(d, "crate-before.json");
            // a file that isn't there is an empty answer; one that is there and can't be read is an error, never "empty"
            try { r.put("text", f.exists() ? new String(readFile(f), StandardCharsets.UTF_8) : ""); } catch (Exception e) { call.reject("read"); return; }
            try { r.put("before", old.exists() ? new String(readFile(old), StandardCharsets.UTF_8) : ""); } catch (Exception e) { r.put("before", ""); }
            call.resolve(r);
        });
    }

    private String shared = "";

    private void takeShared(android.content.Intent i) {
        if (i == null || !android.content.Intent.ACTION_SEND.equals(i.getAction()) || (i.getFlags() & android.content.Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        CharSequence t = i.getCharSequenceExtra(android.content.Intent.EXTRA_TEXT); if (t == null) return;
        shared = t.length() > 3000 ? t.subSequence(0, 3000).toString() : t.toString();
        i.setAction(android.content.Intent.ACTION_MAIN); i.removeExtra(android.content.Intent.EXTRA_TEXT); // once only
    }

    @Override
    protected void handleOnNewIntent(android.content.Intent i) { super.handleOnNewIntent(i); takeShared(i); if (!shared.isEmpty()) notifyListeners("shared", new JSObject()); }

    /** the link another app shared with this one, handed over once */
    @PluginMethod
    public void shared(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (shared.isEmpty()) takeShared(getActivity().getIntent()); JSObject r = new JSObject(); r.put("text", shared); shared = ""; call.resolve(r); });
    }

    /** Discogs' own site over the app, with one bar of ours under it. Only the address is read: when it is a record, the button lights up */
    @PluginMethod
    public void discogs(PluginCall call) {
        final JSObject words = call.getObject("words", new JSObject());
        final String q = call.getString("q", ""), image = call.getString("image", "");
        getActivity().runOnUiThread(() -> new PolarisWeb(getActivity(), q, image, words, (link) -> { JSObject r = new JSObject(); r.put("link", link == null ? "" : link); call.resolve(r); }).show());
    }

    /** your photos, one small file each */
    private File picFile(String id) {
        if (id == null || !id.matches("[A-Za-z0-9_-]{1,64}")) return null;
        File d = new File(getContext().getFilesDir(), "pics"); d.mkdirs(); return new File(d, id + ".txt");
    }

    @PluginMethod
    public void picSave(PluginCall call) {
        final File f = picFile(call.getString("id")); final String data = call.getString("data", "");
        if (f == null || data == null || !data.startsWith("data:image/") || data.length() > 2000000) { call.reject("picture"); return; }
        crateLine.execute(() -> { try { writeFile(f, data.getBytes(StandardCharsets.UTF_8)); call.resolve(); } catch (Exception e) { call.reject("write"); } });
    }

    @PluginMethod
    public void picLoad(PluginCall call) {
        final File f = picFile(call.getString("id")); if (f == null) { call.reject("picture"); return; }
        crateLine.execute(() -> { try { JSObject r = new JSObject(); r.put("data", new String(readFile(f), StandardCharsets.UTF_8)); call.resolve(r); } catch (Exception e) { call.reject("read"); } });
    }

    @PluginMethod
    public void picList(PluginCall call) {
        crateLine.execute(() -> {
            com.getcapacitor.JSArray ids = new com.getcapacitor.JSArray(); String[] l = new File(getContext().getFilesDir(), "pics").list();
            if (l != null) for (String n : l) if (n.endsWith(".txt")) ids.put(n.substring(0, n.length() - 4));
            JSObject r = new JSObject(); r.put("ids", ids); call.resolve(r);
        });
    }

    @PluginMethod
    public void picDrop(PluginCall call) {
        final File f = picFile(call.getString("id")); if (f == null) { call.reject("picture"); return; }
        crateLine.execute(() -> { f.delete(); call.resolve(); });
    }

    /** stickers and sheets through Android's print service (or Save as PDF from the same screen) */
    private WebView printWeb;

    @PluginMethod
    public void printPage(PluginCall call) {
        final String html = call.getString("html");
        final String name = call.getString("name", "Polaris Selector");
        final String size = call.getString("size", "letter");
        if (html == null) { call.reject("no html"); return; }
        getActivity().runOnUiThread(() -> {
            WebView w = new WebView(getActivity());
            printWeb = w;
            w.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    view.postDelayed(() -> {
                        PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                        PrintAttributes.Builder b = new PrintAttributes.Builder();
                        if ("a4".equals(size)) b.setMediaSize(PrintAttributes.MediaSize.ISO_A4);
                        else if ("letter".equals(size)) b.setMediaSize(PrintAttributes.MediaSize.NA_LETTER);
                        else {
                            String[] p = size.split(",");
                            try {
                                int wm = (int) Math.round(Double.parseDouble(p[0]) / 25.4 * 1000), hm = (int) Math.round(Double.parseDouble(p[1]) / 25.4 * 1000);
                                b.setMediaSize(new PrintAttributes.MediaSize("polaris_" + size, "Label " + size + " mm", wm, hm));
                            } catch (Exception e) { b.setMediaSize(PrintAttributes.MediaSize.NA_LETTER); }
                        }
                        b.setMinMargins(PrintAttributes.Margins.NO_MARGINS);
                        pm.print(name, view.createPrintDocumentAdapter(name), b.build());
                        JSObject r = new JSObject(); r.put("printed", true); call.resolve(r);
                    }, 500);
                }
            });
            w.loadDataWithBaseURL("https://localhost/", html, "text/html", "utf-8", null);
        });
    }
}
