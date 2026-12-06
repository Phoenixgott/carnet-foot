import java.util.Properties
import javax.inject.Inject

plugins {
    id("com.android.application")
}

// ---------------------------------------------------------------------------
// Version : lue dans android/version.properties (une ligne à changer par chapitre)
// ---------------------------------------------------------------------------
val versionProps = Properties().apply {
    rootProject.file("version.properties").inputStream().use { load(it) }
}
val appVersionName: String = versionProps.getProperty("versionName")
    ?: error("versionName manquant dans version.properties")
val appVersionCode: Int = versionProps.getProperty("versionCode")?.trim()?.toInt()
    ?: error("versionCode manquant dans version.properties")

// ---------------------------------------------------------------------------
// Signature release : clé fournie par variables d'environnement (jamais dans le dépôt).
//   OEIL_KEYSTORE           chemin du fichier .jks
//   OEIL_KEYSTORE_PASSWORD  mot de passe du keystore
//   OEIL_KEY_ALIAS          alias de la clé (défaut : oeil-bastille)
//   OEIL_KEY_PASSWORD       mot de passe de la clé (défaut : celui du keystore)
// Sans OEIL_KEYSTORE, assembleRelease produit un APK non signé.
// Voir scripts/build-apk.sh qui crée une clé de test locale si besoin.
// ---------------------------------------------------------------------------
val keystorePath: String? = System.getenv("OEIL_KEYSTORE")?.takeIf { it.isNotBlank() }

// ---------------------------------------------------------------------------
// Copie du jeu (../www) dans les assets AU BUILD : rien n'est dupliqué dans le dépôt.
// Le contenu arrive dans l'APK sous assets/www/… (servi par WebViewAssetLoader).
// ---------------------------------------------------------------------------
abstract class CopierWww : DefaultTask() {
    @get:InputDirectory
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val source: DirectoryProperty

    @get:OutputDirectory
    abstract val sortie: DirectoryProperty

    @get:Inject
    abstract val fs: FileSystemOperations

    @TaskAction
    fun copier() {
        val src = source.get().asFile
        if (!File(src, "index.html").isFile) {
            logger.warn("ATTENTION : ${src}/index.html est absent : l'APK n'affichera rien.")
        }
        fs.sync {
            from(src)
            into(sortie.dir("www"))
            exclude("**/.DS_Store", "**/Thumbs.db", "**/*.map", "**/.*")
        }
    }
}

val copierWww = tasks.register<CopierWww>("copierWww") {
    description = "Copie ../www (le jeu) dans les assets générés."
    source.set(rootProject.layout.projectDirectory.dir("../www"))
    sortie.set(layout.buildDirectory.dir("generated/assets/jeu"))
}

android {
    namespace = "fr.oeildebastille.jeu"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.oeildebastille.jeu"
        minSdk = 24
        targetSdk = 35
        versionCode = appVersionCode
        versionName = appVersionName
        // Seules les ressources françaises (et par défaut) sont gardées.
        androidResources.localeFilters += listOf("fr")
    }

    signingConfigs {
        if (keystorePath != null) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = System.getenv("OEIL_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("OEIL_KEY_ALIAS") ?: "oeil-bastille"
                keyPassword = System.getenv("OEIL_KEY_PASSWORD") ?: System.getenv("OEIL_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        getByName("debug") {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        getByName("release") {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (keystorePath != null) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        buildConfig = false
    }

    packaging {
        resources.excludes += listOf("META-INF/*.version", "META-INF/**/LICENSE*", "kotlin/**", "DebugProbesKt.bin")
    }

    lint {
        // Le mode portrait est voulu (jeu pensé pour 360x640 portrait).
        disable += listOf("LockedOrientationActivity", "DiscouragedApi")
        abortOnError = true
    }
}

// Branche la copie de www sur toutes les variantes (dépendances de tâches déclarées proprement).
androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(copierWww, CopierWww::sortie)
    }
}

dependencies {
    implementation("androidx.activity:activity:1.10.1")
    implementation("androidx.core:core:1.16.0")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("androidx.webkit:webkit:1.14.0")
}

tasks.withType<JavaCompile>().configureEach {
    options.compilerArgs.addAll(listOf("-Xlint:deprecation", "-Xlint:unchecked"))
}
