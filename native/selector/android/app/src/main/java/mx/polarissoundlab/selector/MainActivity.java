package mx.polarissoundlab.selector;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PolarisVisionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
