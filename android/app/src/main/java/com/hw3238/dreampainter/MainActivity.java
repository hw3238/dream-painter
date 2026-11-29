package com.hw3238.dreampainter;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * 꿈해몽 AI (Dream Painter) — Capacitor 브리지 액티비티.
 * 다크 테마에 맞춰 WebView 배경과 상태바를 미드나잇 인디고로 고정한다.
 */
public class MainActivity extends BridgeActivity {

    private static final String INK = "#0B0A1E";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DreamSpeechPlugin.class);
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.parseColor(INK));
        getWindow().setNavigationBarColor(Color.parseColor(INK));

        WebView webView = bridge.getWebView();
        webView.setBackgroundColor(Color.parseColor(INK));
        WebSettings settings = webView.getSettings();
        settings.setAllowFileAccess(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptEnabled(true);
    }
}
