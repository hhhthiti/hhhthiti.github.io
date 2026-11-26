package com.thiagosousa.pokedexgatos;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeler;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.List;

final class VisaoLocal {
    private ImageLabeler classificador;

    VisaoLocal(WebView web) {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "PokedexVision",
                    Collections.singleton(MainActivity.ORIGEM),
                    (view, mensagem, origem, paginaPrincipal, retorno) -> {
                        if (paginaPrincipal) analisar(mensagem.getData(), retorno);
                    });
        }
    }

    private void analisar(String mensagem, JavaScriptReplyProxy retorno) {
        if (mensagem == null || mensagem.length() > 1_500_000) return;
        int id = 0;
        try {
            JSONObject pedido = new JSONObject(mensagem);
            id = pedido.getInt("id");
            byte[] dados = Base64.decode(pedido.getString("imagem"), Base64.DEFAULT);
            Bitmap foto = BitmapFactory.decodeByteArray(dados, 0, dados.length);
            if (foto == null) {
                responder(retorno, id, null);
                return;
            }
            if (classificador == null) {
                classificador = ImageLabeling.getClient(new ImageLabelerOptions.Builder()
                        .setConfidenceThreshold(0.35f)
                        .build());
            }
            int identificador = id;
            classificador.process(InputImage.fromBitmap(foto, 0))
                    .addOnSuccessListener(rotulos -> responder(retorno, identificador, rotulos))
                    .addOnFailureListener(erro -> responder(retorno, identificador, null))
                    .addOnCompleteListener(tarefa -> foto.recycle());
        } catch (JSONException | RuntimeException erro) {
            responder(retorno, id, null);
        }
    }

    private void responder(JavaScriptReplyProxy retorno, int id, List<ImageLabel> rotulos) {
        try {
            JSONObject resposta = new JSONObject().put("id", id);
            if (rotulos == null) {
                resposta.put("erro", "Análise indisponível");
            } else {
                JSONArray lista = new JSONArray();
                for (ImageLabel rotulo : rotulos) {
                    lista.put(new JSONObject()
                            .put("indice", rotulo.getIndex())
                            .put("confianca", rotulo.getConfidence()));
                }
                resposta.put("rotulos", lista);
            }
            retorno.postMessage(resposta.toString());
        } catch (JSONException | IllegalStateException ignored) {
            // A página pode ter sido fechada enquanto a análise terminava.
        }
    }

    void close() {
        if (classificador != null) classificador.close();
    }
}
