package fr.pokercoach.app;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.util.Collections;

/**
 * Poker Coach : une seule activité plein écran qui affiche la web app (dist/) copiée dans les
 * assets de l'APK (assets/www). Tout est servi localement par WebViewAssetLoader sous
 * https://appassets.androidplatform.net/assets/www/ : l'app n'a pas la permission INTERNET et
 * refuse toute requête ou navigation vers l'extérieur.
 */
public final class MainActivity extends Activity {

    /** Domaine local réservé de WebViewAssetLoader (ne correspond à aucun serveur réel). */
    private static final String HOTE = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String URL_ACCUEIL = "https://" + HOTE + "/assets/www/index.html";
    /** Vert feutre foncé, couleur de thème (#0d3b2a). */
    private static final int FEUTRE = 0xFF0D3B2A;

    private WebView webView;
    private WebViewAssetLoader chargeur;
    /** Gestion du bouton retour sur Android 13+ (null avant). */
    private RetourAndroid13 retour;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        FrameLayout racine = new FrameLayout(this);
        racine.setBackgroundColor(FEUTRE);
        webView = new WebView(this);
        webView.setBackgroundColor(FEUTRE);
        racine.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(racine);

        activerBordABord(racine);
        configurerWebView();

        if (Build.VERSION.SDK_INT >= 33) {
            retour = new RetourAndroid13(this, webView);
        }

        if (etat == null || webView.restoreState(etat) == null) {
            webView.loadUrl(URL_ACCUEIL);
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configurerWebView() {
        WebSettings reglages = webView.getSettings();
        reglages.setJavaScriptEnabled(true);
        reglages.setDomStorageEnabled(true); // localStorage : progression, bankroll, réglages
        // Aucun accès aux fichiers du téléphone ni aux fournisseurs de contenu.
        reglages.setAllowFileAccess(false);
        reglages.setAllowContentAccess(false);
        reglages.setGeolocationEnabled(false);
        reglages.setSafeBrowsingEnabled(false); // pas d'appel aux serveurs de Google
        reglages.setSupportMultipleWindows(false);
        reglages.setJavaScriptCanOpenWindowsAutomatically(false);
        reglages.setMediaPlaybackRequiresUserGesture(true);
        reglages.setSupportZoom(false);
        reglages.setBuiltInZoomControls(false);
        reglages.setDisplayZoomControls(false);

        chargeur = new WebViewAssetLoader.Builder()
                .setDomain(HOTE)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new ClientLocal());
        // Client par défaut : nécessaire pour que alert()/confirm() s'affichent.
        webView.setWebChromeClient(new WebChromeClient());
    }

    /** Dessin sous les barres système, puis marges égales aux zones système (barres, encoche, clavier). */
    @SuppressWarnings("deprecation")
    private void activerBordABord(View racine) {
        Window fenetre = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            fenetre.setDecorFitsSystemWindows(false);
            WindowInsetsController controleur = fenetre.getInsetsController();
            if (controleur != null) {
                // Icônes claires sur fond vert foncé.
                controleur.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        } else {
            fenetre.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        if (Build.VERSION.SDK_INT < 35) {
            fenetre.setStatusBarColor(Color.TRANSPARENT);
            fenetre.setNavigationBarColor(Color.TRANSPARENT);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            fenetre.setStatusBarContrastEnforced(false);
            fenetre.setNavigationBarContrastEnforced(false);
        }

        racine.setOnApplyWindowInsetsListener((vue, encarts) -> {
            int gauche;
            int haut;
            int droite;
            int bas;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = encarts.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
                gauche = i.left;
                haut = i.top;
                droite = i.right;
                bas = i.bottom;
            } else {
                // Avant Android 11, avec adjustResize, le clavier est inclus dans le bas.
                gauche = encarts.getSystemWindowInsetLeft();
                haut = encarts.getSystemWindowInsetTop();
                droite = encarts.getSystemWindowInsetRight();
                bas = encarts.getSystemWindowInsetBottom();
                if (Build.VERSION.SDK_INT >= 28) {
                    DisplayCutout encoche = encarts.getDisplayCutout();
                    if (encoche != null) {
                        gauche = Math.max(gauche, encoche.getSafeInsetLeft());
                        haut = Math.max(haut, encoche.getSafeInsetTop());
                        droite = Math.max(droite, encoche.getSafeInsetRight());
                        bas = Math.max(bas, encoche.getSafeInsetBottom());
                    }
                }
            }
            vue.setPadding(gauche, haut, droite, bas);
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : encarts.consumeSystemWindowInsets();
        });
        racine.requestApplyInsets();
    }

    private static boolean estInterne(Uri url) {
        return url != null && "https".equals(url.getScheme()) && HOTE.equals(url.getHost());
    }

    /** Réponse vide renvoyée pour toute ressource qui n'est pas un fichier de l'app. */
    private static WebResourceResponse introuvable() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void majRetour() {
        if (retour != null) {
            retour.mettreAJour();
        }
    }

    private final class ClientLocal extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView vue, WebResourceRequest requete) {
            WebResourceResponse reponse = chargeur.shouldInterceptRequest(requete.getUrl());
            // Hors des fichiers embarqués : rien n'est chargé (et rien ne part sur le réseau).
            return reponse != null ? reponse : introuvable();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView vue, WebResourceRequest requete) {
            // Navigation interne : autorisée. Liens externes (http, https, tel:, mailto:, intent:…) : ignorés.
            return !estInterne(requete.getUrl());
        }

        @Override
        public void doUpdateVisitedHistory(WebView vue, String url, boolean rechargement) {
            majRetour();
        }

        @Override
        public void onPageFinished(WebView vue, String url) {
            majRetour();
        }

        @Override
        public boolean onRenderProcessGone(WebView vue, RenderProcessGoneDetail detail) {
            // Le moteur de rendu a planté ou a été arrêté par le système : on reconstruit l'écran
            // au lieu de laisser l'app se fermer.
            if (vue == webView) {
                if (retour != null) {
                    retour.retirer();
                    retour = null;
                }
                ViewGroup parent = (ViewGroup) vue.getParent();
                if (parent != null) {
                    parent.removeView(vue);
                }
                vue.destroy();
                webView = null;
                recreate();
            }
            return true;
        }
    }

    /** Android 12 et avant : bouton retour = page précédente de la WebView, sinon quitter. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    /**
     * Android 13+ (retour prédictif) : le rappel n'est actif que lorsque la WebView a un
     * historique ; sinon le système gère le retour (animation « retour à l'accueil », sortie).
     */
    @TargetApi(33)
    private static final class RetourAndroid13 implements OnBackInvokedCallback {
        private final Activity activite;
        private final WebView vue;
        private boolean inscrit;

        RetourAndroid13(Activity activite, WebView vue) {
            this.activite = activite;
            this.vue = vue;
        }

        void mettreAJour() {
            boolean besoin = vue.canGoBack();
            if (besoin == inscrit) {
                return;
            }
            OnBackInvokedDispatcher repartiteur = activite.getOnBackInvokedDispatcher();
            if (besoin) {
                repartiteur.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this);
            } else {
                repartiteur.unregisterOnBackInvokedCallback(this);
            }
            inscrit = besoin;
        }

        void retirer() {
            if (inscrit) {
                activite.getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(this);
                inscrit = false;
            }
        }

        @Override
        public void onBackInvoked() {
            if (vue.canGoBack()) {
                vue.goBack();
            } else {
                mettreAJour();
                activite.moveTaskToBack(true);
            }
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        if (webView != null) {
            webView.saveState(etat);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        majRetour();
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (retour != null) {
            retour.retirer();
            retour = null;
        }
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) {
                parent.removeView(webView);
            }
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
