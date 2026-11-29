package com.hw3238.dreampainter;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.Locale;

/**
 * 안드로이드 WebView 에는 Web Speech API 가 없어서, 기기의 SpeechRecognizer 로
 * 한국어(ko-KR) 음성 인식을 제공하는 Capacitor 플러그인.
 * 이벤트: partial({text}), final({text}), error({message}), state({listening})
 */
@CapacitorPlugin(
    name = "DreamSpeech",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class DreamSpeechPlugin extends Plugin {

    private SpeechRecognizer recognizer;
    private Intent intent;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean listening = false;
    private StringBuilder finalBuffer = new StringBuilder();

    @Override
    public void load() {
        intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, Locale.KOREA.toString());
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", SpeechRecognizer.isRecognitionAvailable(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (getPermissionState("microphone") == com.getcapacitor.PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("microphone", call, "permissionCallback");
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("microphone") == com.getcapacitor.PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void start(final PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("이 기기에서 음성 인식을 사용할 수 없습니다.");
            return;
        }
        if (getPermissionState("microphone") != com.getcapacitor.PermissionState.GRANTED) {
            call.reject("마이크 권한이 필요합니다.");
            return;
        }
        handler.post(
            new Runnable() {
                @Override
                public void run() {
                    try {
                        stopInternal();
                        finalBuffer = new StringBuilder();
                        recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                        recognizer.setRecognitionListener(listener);
                        recognizer.startListening(intent);
                        listening = true;
                        JSObject state = new JSObject();
                        state.put("listening", true);
                        notifyListeners("state", state);
                        call.resolve();
                    } catch (Exception e) {
                        call.reject("음성 인식을 시작하지 못했습니다: " + e.getMessage());
                    }
                }
            }
        );
    }

    @PluginMethod
    public void stop(final PluginCall call) {
        handler.post(
            new Runnable() {
                @Override
                public void run() {
                    stopInternal();
                    call.resolve();
                }
            }
        );
    }

    private void stopInternal() {
        if (recognizer != null) {
            try {
                recognizer.stopListening();
                recognizer.cancel();
                recognizer.destroy();
            } catch (Exception ignored) {
                // no-op
            }
            recognizer = null;
        }
        if (listening) {
            listening = false;
            JSObject state = new JSObject();
            state.put("listening", false);
            notifyListeners("state", state);
        }
    }

    private void emit(String event, String key, String value) {
        JSObject data = new JSObject();
        data.put(key, value);
        notifyListeners(event, data);
    }

    private final RecognitionListener listener = new RecognitionListener() {
        @Override
        public void onReadyForSpeech(Bundle params) {}

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float rmsdB) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onError(int error) {
            String message;
            switch (error) {
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                    message = "소리가 들리지 않았어요. 다시 말씀해 주세요.";
                    break;
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                    message = "마이크 권한이 필요해요.";
                    break;
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                    message = "음성 인식 서버에 연결하지 못했어요.";
                    break;
                default:
                    message = "음성 인식에 문제가 생겼어요. 타자로 적어주세요.";
            }
            emit("error", "message", message);
            stopInternal();
        }

        @Override
        public void onResults(Bundle results) {
            ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null && !matches.isEmpty()) {
                String text = matches.get(0);
                if (finalBuffer.length() > 0) finalBuffer.append(' ');
                finalBuffer.append(text);
                emit("final", "text", finalBuffer.toString().trim());
            }
            stopInternal();
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
            ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null && !matches.isEmpty()) {
                String live = matches.get(0);
                String prefix = finalBuffer.length() > 0 ? finalBuffer.toString() + " " : "";
                emit("partial", "text", (prefix + live).trim());
            }
        }

        @Override
        public void onEvent(int eventType, Bundle params) {}
    };

    @Override
    protected void handleOnDestroy() {
        stopInternal();
        super.handleOnDestroy();
    }
}
