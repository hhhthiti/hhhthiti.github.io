package com.thiagosousa.pokedexgatos;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final int ESCOLHER_FOTO = 1;
    static final String ORIGEM = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN;

    private WebView web;
    private VisaoLocal visao;
    private ValueCallback<Uri[]> seletor;
    private Uri fotoCapturada;
    private File arquivoCapturado;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(0xff171122);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        WebViewAssetLoader arquivos = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest pedido) {
                return arquivos.shouldInterceptRequest(pedido.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest pedido) {
                Uri url = pedido.getUrl();
                return !"https".equals(url.getScheme())
                        || !WebViewAssetLoader.DEFAULT_DOMAIN.equals(url.getHost())
                        || !"/assets/index.html".equals(url.getPath());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> retorno,
                                             FileChooserParams parametros) {
                return abrirSeletor(retorno, parametros.isCaptureEnabled());
            }
        });
        visao = new VisaoLocal(web);
        setContentView(web);
        web.loadUrl(ORIGEM + "/assets/index.html");
    }

    private boolean abrirSeletor(ValueCallback<Uri[]> retorno, boolean usarCamera) {
        if (seletor != null) {
            retorno.onReceiveValue(null);
            return true;
        }

        seletor = retorno;
        if (usarCamera) {
            try {
                abrirCamera();
                return true;
            } catch (IOException | ActivityNotFoundException erro) {
                limparCaptura();
                Toast.makeText(this, "Câmera indisponível. Escolha uma imagem.", Toast.LENGTH_SHORT).show();
            }
        }

        Intent galeria = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        galeria.addCategory(Intent.CATEGORY_OPENABLE);
        galeria.setType("image/*");
        try {
            startActivityForResult(galeria, ESCOLHER_FOTO);
        } catch (ActivityNotFoundException erro) {
            finalizarSelecao(null);
            Toast.makeText(this, "Não foi possível abrir a galeria.", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    private void abrirCamera() throws IOException {
        File pasta = new File(getCacheDir(), "fotos");
        if (!pasta.isDirectory() && !pasta.mkdirs()) {
            throw new IOException("Não foi possível criar a pasta da câmera.");
        }
        arquivoCapturado = File.createTempFile("foto-", ".jpg", pasta);
        fotoCapturada = FileProvider.getUriForFile(this, getPackageName() + ".fotos", arquivoCapturado);
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        camera.putExtra(MediaStore.EXTRA_OUTPUT, fotoCapturada);
        camera.setClipData(ClipData.newRawUri("Foto", fotoCapturada));
        camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        startActivityForResult(camera, ESCOLHER_FOTO);
    }

    private void limparCaptura() {
        if (arquivoCapturado != null) arquivoCapturado.delete();
        arquivoCapturado = null;
        fotoCapturada = null;
    }

    @Override
    protected void onActivityResult(int codigo, int resultado, Intent dados) {
        super.onActivityResult(codigo, resultado, dados);
        if (codigo != ESCOLHER_FOTO || seletor == null) return;
        Uri foto = null;
        if (resultado == RESULT_OK) {
            if (arquivoCapturado != null && arquivoCapturado.length() > 0) {
                foto = fotoCapturada;
            } else if (dados != null) {
                foto = dados.getData();
            }
        }
        if (foto != null && foto.equals(fotoCapturada)) {
            // O WebView ainda precisa ler o arquivo. O Android pode liberar o cache depois.
            arquivoCapturado = null;
            fotoCapturada = null;
        } else {
            limparCaptura();
        }
        finalizarSelecao(foto);
    }

    private void finalizarSelecao(Uri foto) {
        ValueCallback<Uri[]> retorno = seletor;
        seletor = null;
        retorno.onReceiveValue(foto == null ? null : new Uri[]{foto});
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
                "document.querySelector('#editor').open"
                        + " && (document.querySelector('#fechar').click(), true)",
                aberto -> {
                    if ("true".equals(aberto)) return;
                    if (web.canGoBack()) web.goBack();
                    else super.onBackPressed();
                });
    }

    @Override
    protected void onDestroy() {
        if (seletor != null) finalizarSelecao(null);
        limparCaptura();
        visao.close();
        web.destroy();
        super.onDestroy();
    }
}
