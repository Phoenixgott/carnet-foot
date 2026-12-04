package fr.pokercoach.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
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
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.annotation.RequiresApi;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Set;

/**
 * Poker Coach : une seule activité plein écran qui affiche la web app (dist/) copiée dans les
 * assets de l'APK (assets/www). Tout est servi localement par WebViewAssetLoader sous
 * https://appassets.androidplatform.net/assets/www/ : l'app n'a pas la permission INTERNET et
 * refuse toute requête ou navigation vers l'extérieur.
 */
public final class MainActivity extends Activity {

    /** Domaine local réservé de WebViewAssetLoader (ne correspond à aucun serveur réel). */
    private static final String HOTE = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String ORIGINE = "https://" + HOTE;
    private static final String URL_ACCUEIL = ORIGINE + "/assets/www/index.html";
    /** Vert feutre foncé, couleur de thème (#0d3b2a). */
    private static final int FEUTRE = 0xFF0D3B2A;

    private static final int CODE_OUVRIR_FICHIER = 1;
    private static final int CODE_ENREGISTRER_FICHIER = 2;

    /** Objet JavaScript injecté (uniquement pour l'origine locale) pour enregistrer un fichier. */
    private static final String PONT = "PokerCoachAndroid";

    /**
     * Script injecté au début de chaque page locale : un lien de téléchargement
     * {@code <a download href="blob:…">} (ex. « Télécharger un fichier » de sauvegarde) ne
     * fonctionne pas tel quel dans une WebView ; on récupère le Blob et on le transmet à
     * l'app, qui ouvre la fenêtre système « Enregistrer sous ». Fichiers texte uniquement.
     */
    private static final String SCRIPT_TELECHARGEMENT = """
            (function () {
              if (window.__pokerCoachTelechargement) return;
              window.__pokerCoachTelechargement = true;
              var blobs = new Map();
              var creer = URL.createObjectURL, revoquer = URL.revokeObjectURL;
              URL.createObjectURL = function (objet) {
                var url = creer.call(URL, objet);
                if (objet instanceof Blob) blobs.set(url, objet);
                return url;
              };
              URL.revokeObjectURL = function (url) {
                blobs.delete(url);
                return revoquer.call(URL, url);
              };
              document.addEventListener('click', function (e) {
                var lien = e.target && e.target.closest ? e.target.closest('a[download]') : null;
                var pont = window.PokerCoachAndroid;
                if (!lien || !pont) return;
                var blob = blobs.get(lien.href);
                if (!blob) return;
                e.preventDefault();
                blob.text().then(function (texte) {
                  pont.postMessage(JSON.stringify({
                    nom: lien.getAttribute('download') || 'poker-coach.txt',
                    type: blob.type || 'text/plain',
                    texte: texte
                  }));
                });
              }, true);
            })();
            """;

    private WebView webView;
    private WebViewAssetLoader chargeur;
    /** Gestion du bouton retour sur Android 13+ (null avant). */
    private RetourAndroid13 retour;
    /** Champ <input type="file"> en attente du choix de l'utilisateur. */
    private ValueCallback<Uri[]> rappelFichier;
    /** Contenu à écrire quand l'utilisateur aura choisi où enregistrer. */
    private String texteAEnregistrer;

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
        // Aucun accès direct aux fichiers du téléphone ni aux fournisseurs de contenu
        // (un fichier n'est lu que si l'utilisateur le choisit lui-même, voir onShowFileChooser).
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
        webView.setWebChromeClient(new ChromeLocal());

        // Téléchargement des sauvegardes : nécessite une WebView récente (sinon, bouton sans effet).
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                Set<String> origines = Collections.singleton(ORIGINE);
                WebViewCompat.addWebMessageListener(webView, PONT, origines,
                        (vue, message, origine, cadrePrincipal, reponse) -> {
                            if (cadrePrincipal && message.getType() == WebMessageCompat.TYPE_STRING) {
                                demanderEnregistrement(message.getData());
                            }
                        });
                WebViewCompat.addDocumentStartJavaScript(webView, SCRIPT_TELECHARGEMENT, origines);
            }
        }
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
        if (Build.VERSION.SDK_INT >= 33 && retour != null) {
            retour.mettreAJour();
        }
    }

    private void retirerRetour() {
        if (Build.VERSION.SDK_INT >= 33 && retour != null) {
            retour.retirer();
        }
        retour = null;
    }

    private void message(int texte) {
        Toast.makeText(this, texte, Toast.LENGTH_LONG).show();
    }

    // ------------------------------------------------------------------ fichiers (sauvegardes)

    /** Reçoit {nom, type, texte} du script de téléchargement et ouvre « Enregistrer sous ». */
    private void demanderEnregistrement(String json) {
        try {
            JSONObject fichier = new JSONObject(json);
            String nom = fichier.optString("nom", "poker-coach.txt").replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
            if (nom.isEmpty() || nom.length() > 120) {
                nom = "poker-coach.txt";
            }
            String type = fichier.optString("type", "");
            texteAEnregistrer = fichier.getString("texte");
            Intent enregistrer = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(type.isEmpty() ? "text/plain" : type)
                    .putExtra(Intent.EXTRA_TITLE, nom);
            startActivityForResult(enregistrer, CODE_ENREGISTRER_FICHIER);
        } catch (JSONException | ActivityNotFoundException e) {
            texteAEnregistrer = null;
            message(R.string.fichier_echec);
        }
    }

    private void ecrireFichier(Uri destination, String texte) {
        try (OutputStream sortie = getContentResolver().openOutputStream(destination)) {
            if (sortie == null) {
                throw new IOException("flux indisponible");
            }
            sortie.write(texte.getBytes(StandardCharsets.UTF_8));
            message(R.string.fichier_enregistre);
        } catch (IOException | SecurityException e) {
            message(R.string.fichier_echec);
        }
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent donnees) {
        super.onActivityResult(code, resultat, donnees);
        if (code == CODE_OUVRIR_FICHIER) {
            if (rappelFichier != null) {
                rappelFichier.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultat, donnees));
                rappelFichier = null;
            }
        } else if (code == CODE_ENREGISTRER_FICHIER) {
            String texte = texteAEnregistrer;
            texteAEnregistrer = null;
            Uri destination = donnees != null ? donnees.getData() : null;
            if (resultat == RESULT_OK && destination != null && texte != null) {
                ecrireFichier(destination, texte);
            }
        }
    }

    // ------------------------------------------------------------------ clients WebView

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
                retirerRetour();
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

    private final class ChromeLocal extends WebChromeClient {
        /** <input type="file"> : sélecteur de fichiers du système (aucune permission nécessaire). */
        @Override
        public boolean onShowFileChooser(WebView vue, ValueCallback<Uri[]> rappel, FileChooserParams params) {
            if (rappelFichier != null) {
                rappelFichier.onReceiveValue(null);
            }
            Intent ouvrir = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*");
            try {
                startActivityForResult(ouvrir, CODE_OUVRIR_FICHIER);
            } catch (ActivityNotFoundException e) {
                rappelFichier = null;
                message(R.string.aucun_selecteur);
                return false;
            }
            rappelFichier = rappel;
            return true;
        }
    }

    // ------------------------------------------------------------------ bouton retour

    /** Android 12 et avant : bouton retour = page précédente de la WebView, sinon quitter. */
    @Override
    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation") // Android 13+ : géré par RetourAndroid13 (OnBackInvokedCallback)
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
    @RequiresApi(33)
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

    // ------------------------------------------------------------------ cycle de vie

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
        retirerRetour();
        if (rappelFichier != null) {
            rappelFichier.onReceiveValue(null);
            rappelFichier = null;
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
