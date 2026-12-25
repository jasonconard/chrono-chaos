package com.conardjason.fpsarcade;

import android.content.Context;
import android.content.Intent;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.media.AudioAttributes;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Le gyroscope, le vibreur et les fichiers, exposés au jeu sous le nom `FpsFeel`. L'appel est
 * direct, sans les messages de Capacitor : le jeu lit la rotation à chaque image, au
 * plus près de l'affichage.
 */
@CapacitorPlugin(name = "FpsFeel")
public class FeelPlugin extends Plugin implements SensorEventListener {

    /** 200 mesures par seconde : le maximum sans autorisation spéciale */
    private static final int PERIOD_US = 5000;
    private static final float NS = 1e-9f;

    private SensorManager sensors;
    private Sensor gyroscope;
    private Sensor gravity;
    private Vibrator vibrator;
    private MapFiles files;
    private Handler handler;
    private HandlerThread thread;
    private boolean wanted;
    private boolean listening;

    /** Rotation depuis la dernière lecture (rad), axes du téléphone */
    private final float[] turn = new float[3];
    private final float[] down = new float[3];
    private long last;

    @Override
    public void load() {
        Context context = getContext();
        sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        gyroscope = sensors.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        gravity = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
        thread = new HandlerThread("gyroscope");
        thread.start();
        handler = new Handler(thread.getLooper());
        files = new MapFiles(getActivity(), () -> getBridge().triggerWindowJSEvent("chrono-fichier"));
        files.look(getActivity().getIntent());
        getBridge().getWebView().addJavascriptInterface(new Api(), "FpsFeel");
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        files.look(intent);
    }

    @Override
    protected void handleOnPause() {
        listen(false);
        vibrator.cancel();
    }

    @Override
    protected void handleOnResume() {
        listen(true);
    }

    @Override
    protected void handleOnDestroy() {
        listen(false);
        thread.quitSafely();
    }

    /** Le capteur ne tourne que si le jeu le veut et que l'app est devant */
    private synchronized void listen(boolean front) {
        boolean on = front && wanted;
        if (on == listening) {
            return;
        }
        listening = on;
        if (on) {
            last = 0;
            turn[0] = turn[1] = turn[2] = 0;
            sensors.registerListener(this, gyroscope, PERIOD_US, handler);
            sensors.registerListener(this, gravity, PERIOD_US * 4, handler);
        } else {
            sensors.unregisterListener(this);
        }
    }

    @Override
    public synchronized void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_GRAVITY) {
            System.arraycopy(event.values, 0, down, 0, 3);
            return;
        }
        float dt = (event.timestamp - last) * NS;
        // (un trou dans les mesures ne doit pas faire sauter le regard)
        if (last != 0 && dt < 0.1f) {
            for (int i = 0; i < 3; i++) {
                turn[i] += event.values[i] * dt;
            }
        }
        last = event.timestamp;
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    private synchronized String takeTurn() {
        String out = turn[0] + " " + turn[1] + " " + turn[2] + " "
            + down[0] + " " + down[1] + " " + down[2];
        turn[0] = turn[1] = turn[2] = 0;
        return out;
    }

    /** Ce que le jeu voit. Appelé hors du fil principal. */
    private final class Api {

        @JavascriptInterface
        public boolean hasGyro() {
            return gyroscope != null && gravity != null;
        }

        @JavascriptInterface
        public boolean hasVibrator() {
            return vibrator.hasVibrator();
        }

        @JavascriptInterface
        public void gyro(boolean on) {
            wanted = on && hasGyro();
            listen(wanted);
        }

        /** « x y z gx gy gz » : la rotation depuis le dernier appel, puis la gravité */
        @JavascriptInterface
        public String turn() {
            return takeTurn();
        }

        /** Passe un texte à une autre app, au choix du joueur */
        @JavascriptInterface
        public void share(String text) {
            Intent send = new Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, text);
            getActivity().startActivity(Intent.createChooser(send, null));
        }

        /** Pareil pour une carte en fichier, en base64 */
        @JavascriptInterface
        public void shareFile(String name, String base64) {
            files.send(name, base64);
        }

        /** Le fichier ouvert depuis une autre app, en base64, une seule fois ; vide : aucun */
        @JavascriptInterface
        public String takeFile() {
            return files.take();
        }

        /** Durées (ms) et forces (0 à 255), séparées par des virgules ; vide : arrêt */
        @JavascriptInterface
        public void vibrate(String times, String forces) {
            if (times.isEmpty()) {
                vibrator.cancel();
                return;
            }
            String[] t = times.split(",");
            String[] f = forces.split(",");
            long[] timings = new long[t.length];
            int[] amplitudes = new int[t.length];
            for (int i = 0; i < t.length; i++) {
                timings[i] = Long.parseLong(t[i]);
                amplitudes[i] = Integer.parseInt(f[i]);
            }
            vibrator.vibrate(
                VibrationEffect.createWaveform(timings, amplitudes, -1),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build());
        }
    }
}
