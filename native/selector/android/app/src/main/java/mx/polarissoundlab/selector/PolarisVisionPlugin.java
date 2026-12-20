package mx.polarissoundlab.selector;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;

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

import java.util.List;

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
}
