package com.conardjason.fpsarcade;

import android.app.Activity;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;

import androidx.core.content.FileProvider;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.atomic.AtomicReference;

/** Les cartes en fichier : envoyées à une autre app, ou touchées dans une autre app. */
final class MapFiles {

    /** Le plus gros colis que le jeu accepte (game/parcel.ts), et un octet pour le voir dépasser */
    private static final int MOST = 512 * 1024 + 1;
    private static final long HOUR_MS = 3_600_000;
    /** Un fichier qu'on n'a pas pu lire : le jeu le dira */
    private static final String UNREADABLE = "!";

    private final Activity activity;
    private final Runnable arrived;
    private final AtomicReference<String> waiting = new AtomicReference<>("");

    MapFiles(Activity activity, Runnable arrived) {
        this.activity = activity;
        this.arrived = arrived;
    }

    /** Rendu une seule fois ; vide : aucun */
    String take() {
        return waiting.getAndSet("");
    }

    /** Ouvre le choix d'une app à qui passer ce fichier */
    void send(String name, String base64) {
        try {
            File file = write(name, Base64.decode(base64, Base64.DEFAULT));
            Uri uri = FileProvider.getUriForFile(
                activity, activity.getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND)
                .setType("application/octet-stream")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(name, uri));
            Intent choice = Intent.createChooser(send, null);
            // (le jeu sait ouvrir ce fichier, mais il l'a déjà)
            choice.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,
                new ComponentName[] { activity.getComponentName() });
            activity.startActivity(choice);
        } catch (IOException | IllegalArgumentException error) {
            Log.w("FpsArcade", "Carte non envoyée", error);
        }
    }

    /** Dans le seul dossier que les autres apps peuvent lire (res/xml/file_paths.xml) */
    private File write(String name, byte[] bytes) throws IOException {
        File folder = new File(activity.getCacheDir(), "cartes");
        folder.mkdirs();
        File[] old = folder.listFiles();
        if (old != null) {
            for (File file : old) {
                // (l'app qui l'a reçu a pu ne pas finir de le lire)
                if (System.currentTimeMillis() - file.lastModified() > HOUR_MS) {
                    file.delete();
                }
            }
        }
        File file = new File(folder, new File(name).getName());
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }
        return file;
    }

    /** L'app s'ouvre, ou revient devant, avec peut-être un fichier */
    void look(Intent intent) {
        Uri uri = uriOf(intent);
        if (uri == null) {
            return;
        }
        // (relancée depuis les apps récentes, elle ne doit pas le rouvrir)
        activity.setIntent(new Intent(Intent.ACTION_MAIN));
        new Thread(() -> {
            waiting.set(read(uri));
            arrived.run();
        }).start();
    }

    @SuppressWarnings("deprecation")
    private static Uri uriOf(Intent intent) {
        if (intent == null
            || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
            return null;
        }
        Uri uri = Intent.ACTION_VIEW.equals(intent.getAction())
            ? intent.getData()
            : Intent.ACTION_SEND.equals(intent.getAction())
                ? (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM)
                : null;
        // (jamais un chemin : il pourrait désigner nos propres fichiers)
        return uri != null && ContentResolver.SCHEME_CONTENT.equals(uri.getScheme()) ? uri : null;
    }

    private String read(Uri uri) {
        try (InputStream in = activity.getContentResolver().openInputStream(uri)) {
            if (in == null) {
                return UNREADABLE;
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] part = new byte[16 * 1024];
            int size;
            while (out.size() < MOST && (size = in.read(part)) != -1) {
                out.write(part, 0, size);
            }
            return out.size() == 0
                ? UNREADABLE
                : Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (IOException | RuntimeException error) {
            Log.w("FpsArcade", "Carte illisible", error);
            return UNREADABLE;
        }
    }
}
