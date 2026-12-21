package in.vanveer.game;

import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Task;
import com.google.android.play.core.integrity.IntegrityManagerFactory;
import com.google.android.play.core.integrity.StandardIntegrityException;
import com.google.android.play.core.integrity.StandardIntegrityManager;
import com.google.android.play.core.integrity.StandardIntegrityManager.PrepareIntegrityTokenRequest;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityToken;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenProvider;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenRequest;
import com.google.android.play.core.integrity.model.StandardIntegrityErrorCode;

/**
 * Google Play Integrity (Standard request) for online play.
 *
 * The token provider is prepared when the app starts. requestToken(requestHash) returns
 * { token } or { token: null }; it never rejects, so a missing Play Store, an old device or
 * no network only means the game server gets no token. Play is never blocked here.
 */
@CapacitorPlugin(name = "PlayIntegrity")
public class PlayIntegrityPlugin extends Plugin {

    private static final String TAG = "PlayIntegrity";
    // Google Cloud project number of the Firebase project scrapyard-skirmish.
    private static final long CLOUD_PROJECT_NUMBER = 687157857945L;

    private StandardIntegrityManager manager;
    private StandardIntegrityTokenProvider provider;
    private Task<StandardIntegrityTokenProvider> preparing;

    @Override
    public void load() {
        try {
            manager = IntegrityManagerFactory.createStandard(getContext().getApplicationContext());
            prepareProvider();
        } catch (Throwable t) {
            Log.w(TAG, "Play Integrity unavailable: " + t);
            manager = null;
        }
    }

    // Starts preparing a token provider unless one is ready or on its way. Main thread only.
    private synchronized Task<StandardIntegrityTokenProvider> prepareProvider() {
        if (manager == null) return null;
        if (preparing != null && !preparing.isComplete()) return preparing;
        try {
            Task<StandardIntegrityTokenProvider> task = manager.prepareIntegrityToken(
                    PrepareIntegrityTokenRequest.builder()
                            .setCloudProjectNumber(CLOUD_PROJECT_NUMBER)
                            .build());
            preparing = task;
            task.addOnSuccessListener(p -> {
                synchronized (PlayIntegrityPlugin.this) {
                    provider = p;
                }
            });
            task.addOnFailureListener(e -> Log.w(TAG, "prepare failed: " + e));
            return task;
        } catch (Throwable t) {
            Log.w(TAG, "prepare failed: " + t);
            return null;
        }
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        synchronized (this) {
            if (provider == null) prepareProvider();
        }
        JSObject ret = new JSObject();
        ret.put("available", manager != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestToken(PluginCall call) {
        String hash = call.getString("requestHash");
        if (manager == null || hash == null || hash.isEmpty() || hash.length() > 500) {
            resolveToken(call, null);
            return;
        }
        StandardIntegrityTokenProvider ready;
        synchronized (this) {
            ready = provider;
        }
        if (ready != null) {
            request(call, ready, hash, true);
            return;
        }
        Task<StandardIntegrityTokenProvider> task;
        synchronized (this) {
            task = prepareProvider();
        }
        if (task == null) {
            resolveToken(call, null);
            return;
        }
        task.addOnSuccessListener(p -> request(call, p, hash, false));
        task.addOnFailureListener(e -> resolveToken(call, null));
    }

    private void request(PluginCall call, StandardIntegrityTokenProvider p, String hash, boolean retryOnStale) {
        try {
            Task<StandardIntegrityToken> task = p.request(
                    StandardIntegrityTokenRequest.builder().setRequestHash(hash).build());
            task.addOnSuccessListener(response -> resolveToken(call, response.token()));
            task.addOnFailureListener(e -> {
                // A provider that has expired must be prepared again; try once more with a fresh one.
                if (retryOnStale && e instanceof StandardIntegrityException
                        && ((StandardIntegrityException) e).getErrorCode()
                                == StandardIntegrityErrorCode.INTEGRITY_TOKEN_PROVIDER_INVALID) {
                    Task<StandardIntegrityTokenProvider> again;
                    synchronized (PlayIntegrityPlugin.this) {
                        provider = null;
                        again = prepareProvider();
                    }
                    if (again != null) {
                        again.addOnSuccessListener(fresh -> request(call, fresh, hash, false));
                        again.addOnFailureListener(e2 -> resolveToken(call, null));
                        return;
                    }
                }
                Log.w(TAG, "token request failed: " + e);
                resolveToken(call, null);
            });
        } catch (Throwable t) {
            Log.w(TAG, "token request failed: " + t);
            resolveToken(call, null);
        }
    }

    private void resolveToken(PluginCall call, String token) {
        JSObject ret = new JSObject();
        ret.put("token", token);
        call.resolve(ret);
    }
}
