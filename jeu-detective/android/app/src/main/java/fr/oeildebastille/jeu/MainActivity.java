package fr.oeildebastille.jeu;

import android.annotation.SuppressLint;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.util.Collections;

/**
 * L'Œil de Bastille — unique activité : un WebView plein écran qui affiche le jeu web
 * embarqué dans les assets (assets/www/…), servi par WebViewAssetLoader sur
 * https://appassets.androidplatform.net/assets/www/index.html (jamais file://).
 *
 * Contrat avec le jeu (JavaScript) :
 *  - Bouton retour Android : appelle NOIR.retour() s'il existe.
 *      true  → le jeu a géré le retour (fermer un menu, revenir en arrière, demander
 *              confirmation…) ; l'application reste ouverte.
 *      false → l'application se ferme (finish()).
 *  - Mise en arrière-plan : événement window « noir-pause », appel de NOIR.sauvegarder()
 *    s'il existe, puis visibilitychange (hidden) déclenché par webView.onPause().
 *  - Retour au premier plan : événement window « noir-reprise ».
 *  - Aucun accès réseau : pas de permission INTERNET, toute navigation externe est bloquée.
 */
public class MainActivity extends ComponentActivity {

    private static final String TAG = "OeilDeBastille";
    private static final String DOMAINE = WebViewAssetLoader.DEFAULT_DOMAIN; // appassets.androidplatform.net
    private static final String URL_JEU = "https://" + DOMAINE + "/assets/www/index.html";
    /** Durée maximale de l'écran de démarrage si la page tarde (ms). */
    private static final long DUREE_MAX_DEMARRAGE_MS = 2500;

    private WebView webView;
    private WebViewAssetLoader chargeur;
    private volatile boolean pageChargee = false;
    private long debutDemarrage;
    private boolean retourEnCours = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen demarrage = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);

        debutDemarrage = SystemClock.uptimeMillis();
        demarrage.setKeepOnScreenCondition(() ->
                !pageChargee && SystemClock.uptimeMillis() - debutDemarrage < DUREE_MAX_DEMARRAGE_MS);

        // Le débogage à distance (chrome://inspect) n'est actif que sur l'APK debug.
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        FrameLayout racine = new FrameLayout(this);
        racine.setBackgroundColor(Color.BLACK);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        racine.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(racine);

        configurerPleinEcran(racine);
        configurerWebView();
        configurerRetour();

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(URL_JEU);
        }
    }

    // ------------------------------------------------------------------ plein écran

    private void configurerPleinEcran(View racine) {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        masquerBarres();
        // Les barres sont masquées, mais on garde une marge pour l'encoche (caméra) éventuelle.
        ViewCompat.setOnApplyWindowInsetsListener(racine, (v, insets) -> {
            Insets encoche = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
            v.setPadding(encoche.left, encoche.top, encoche.right, encoche.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }

    private void masquerBarres() {
        WindowInsetsControllerCompat controleur =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controleur.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controleur.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) masquerBarres(); // après un dialogue système, une notification…
    }

    // ------------------------------------------------------------------ WebView

    @SuppressLint("SetJavaScriptEnabled")
    private void configurerWebView() {
        chargeur = new WebViewAssetLoader.Builder()
                .setDomain(DOMAINE)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings r = webView.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);          // localStorage persistant (sauvegardes)
        r.setAllowFileAccess(false);           // pas de file://
        r.setAllowContentAccess(false);        // pas de content://
        r.setGeolocationEnabled(false);
        r.setSupportMultipleWindows(false);
        r.setJavaScriptCanOpenWindowsAutomatically(false);
        r.setSupportZoom(false);
        r.setBuiltInZoomControls(false);
        r.setDisplayZoomControls(false);
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        r.setCacheMode(WebSettings.LOAD_NO_CACHE); // tout est local : toujours la version de l'APK
        r.setUseWideViewPort(true);
        r.setLoadWithOverviewMode(false);
        r.setTextZoom(100);

        webView.setWebViewClient(new ClientJeu());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.d(TAG, "[js] " + m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
    }

    private final class ClientJeu extends WebViewClient {

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView vue, WebResourceRequest requete) {
            Uri url = requete.getUrl();
            WebResourceResponse reponse = chargeur.shouldInterceptRequest(url);
            if (reponse != null) return reponse;
            // Tout ce qui n'est pas un asset local est refusé (le jeu ne doit rien charger d'autre).
            Log.w(TAG, "Requête bloquée : " + url);
            return new WebResourceResponse("text/plain", "utf-8", 403, "Interdit",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(@NonNull WebView vue, @NonNull WebResourceRequest requete) {
            Uri url = requete.getUrl();
            boolean local = "https".equals(url.getScheme()) && DOMAINE.equals(url.getHost());
            if (!local) Log.w(TAG, "Navigation externe bloquée : " + url);
            return !local; // true = on bloque
        }

        @Override
        public void onPageFinished(WebView vue, String url) {
            pageChargee = true;
        }

        @Override
        public boolean onRenderProcessGone(WebView vue, RenderProcessGoneDetail detail) {
            // Le moteur de rendu a planté (mémoire…) : on recrée l'activité au lieu de planter.
            Log.e(TAG, "Processus de rendu perdu, redémarrage de l'activité");
            if (webView != null) {
                ((ViewGroup) webView.getParent()).removeView(webView);
                webView.destroy();
                webView = null;
            }
            recreate();
            return true;
        }
    }

    // ------------------------------------------------------------------ bouton retour

    private void configurerRetour() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView == null || !pageChargee) {
                    finish();
                    return;
                }
                if (retourEnCours) return; // un appui est déjà en cours de traitement
                retourEnCours = true;
                webView.evaluateJavascript(
                        "(window.NOIR && NOIR.retour) ? NOIR.retour() : false",
                        resultat -> {
                            retourEnCours = false;
                            // resultat est du JSON : "true", "false", "null"…
                            if ("false".equals(resultat)) finish();
                        });
            }
        });
    }

    // ------------------------------------------------------------------ cycle de vie

    private void envoyerEvenement(String nom) {
        if (webView == null) return;
        webView.evaluateJavascript(
                "try{window.dispatchEvent(new Event('" + nom + "'))}catch(e){}", null);
    }

    @Override
    protected void onPause() {
        // 1) événement « noir-pause » + sauvegarde explicite (NOIR.sauvegarder, fourni par le moteur) ;
        // 2) webView.onPause() fait passer document.visibilityState à « hidden » : le moteur
        //    coupe alors la musique et sauvegarde sur « visibilitychange » (déjà géré côté JS).
        if (webView != null) {
            webView.evaluateJavascript("try{window.dispatchEvent(new Event('noir-pause'));"
                    + "if(window.NOIR&&NOIR.sauvegarder)NOIR.sauvegarder()}catch(e){}", null);
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        masquerBarres();
        if (webView != null) {
            webView.onResume();
            envoyerEvenement("noir-reprise");
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (webView != null) webView.resumeTimers();
    }

    @Override
    protected void onStop() {
        // Application invisible : on gèle les minuteries JS (mini-jeux chronométrés, musique).
        if (webView != null) webView.pauseTimers();
        super.onStop();
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle etat) {
        super.onSaveInstanceState(etat);
        if (webView != null) webView.saveState(etat);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            ((ViewGroup) webView.getParent()).removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
