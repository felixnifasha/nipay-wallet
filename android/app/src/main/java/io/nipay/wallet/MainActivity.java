package io.nipay.wallet;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.util.Set;
import java.util.HashSet;
import java.util.Arrays;

public class MainActivity extends Activity {
    private WebView view;
    private ValueCallback<Uri[]> fileCallback;
    private static final String HOST="appassets.androidplatform.net";
    private static final Set<String> EXPLORERS=new HashSet<>(Arrays.asList("testnet.bscscan.com","bscscan.com","sepolia.etherscan.io","etherscan.io","amoy.polygonscan.com","polygonscan.com","sepolia.basescan.org","basescan.org","sepolia.arbiscan.io","arbiscan.io","sepolia-optimism.etherscan.io","optimistic.etherscan.io","testnet.snowtrace.io","snowtrace.io"));
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        view=new WebView(this);setContentView(view);
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setSafeBrowsingEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view,false);
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        view.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return loader.shouldInterceptRequest(r.getUrl());}
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
                Uri u=r.getUrl();if("https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPath()!=null&&u.getPath().startsWith("/assets/"))return false;
                if(r.isForMainFrame()&&"https".equals(u.getScheme())&&EXPLORERS.contains(u.getHost())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
                return true;
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(fileCallback!=null)fileCallback.onReceiveValue(null);fileCallback=callback;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);intent.setType("application/json");intent.addCategory(Intent.CATEGORY_OPENABLE);
                try{startActivityForResult(intent,42);}catch(Exception e){fileCallback.onReceiveValue(null);fileCallback=null;}return true;
            }
        });
        view.setDownloadListener((url,agent,disposition,mimetype,length)->Toast.makeText(this,"Use Settings > Show encrypted JSON to copy your test backup.",Toast.LENGTH_LONG).show());
        view.loadUrl("https://"+HOST+"/assets/index.html");
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);if(request==42&&fileCallback!=null){fileCallback.onReceiveValue(result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);fileCallback=null;}
    }
    @Override protected void onDestroy(){if(view!=null){view.destroy();view=null;}super.onDestroy();}
}
