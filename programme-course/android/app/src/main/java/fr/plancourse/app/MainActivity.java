package fr.plancourse.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // L'application a son propre réglage de taille, demandé dès l'ouverture. Celui d'Android s'y ajouterait et couperait des mots.
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
