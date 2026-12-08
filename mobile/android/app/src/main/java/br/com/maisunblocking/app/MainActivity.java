package br.com.maisunblocking.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugins que moram neste projeto (não vêm do npm) precisam ser
        // registrados antes do super.onCreate, que monta a ponte.
        registerPlugin(CompraGooglePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
