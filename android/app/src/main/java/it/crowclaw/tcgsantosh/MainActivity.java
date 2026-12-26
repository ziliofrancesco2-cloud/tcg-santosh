package it.crowclaw.tcgsantosh;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// L'app apre il gioco online: ogni aggiornamento pubblicato su GitHub arriva da solo,
// senza reinstallare. Il service worker del gioco lo tiene anche offline.
public class MainActivity extends Activity {
  static final String URL = "https://ziliofrancesco2-cloud.github.io/tcg-santosh/";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setCacheMode(WebSettings.LOAD_DEFAULT);
    web.setBackgroundColor(0xFFECEFF4);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (u.toString().startsWith(URL)) return false;
        startActivity(new Intent(Intent.ACTION_VIEW, u));
        return true;
      }
    });
    setContentView(web);
    if (b != null) web.restoreState(b); else web.loadUrl(URL);
  }
  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
