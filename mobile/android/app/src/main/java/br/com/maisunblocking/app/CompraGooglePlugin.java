package br.com.maisunblocking.app;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.json.JSONException;

/**
 * Compra dos planos do +Unblocking pela Google Play (Play Billing Library).
 *
 * Os planos são "produtos de compra única" consumíveis no Play Console: paga
 * uma vez, soma dias, sem renovação automática, como no site. O app só compra
 * e repassa o token da compra; quem confere na Google Play Developer API e
 * soma os dias é o servidor (/api/billing/google), que também CONSOME a
 * compra depois de registrar — assim o aluno pode comprar o mesmo plano de
 * novo no futuro. Se o app fechar no meio, a compra não consumida volta em
 * "pendentes" e é reenviada.
 *
 * O obfuscatedAccountId é o id do aluno (UUID do Supabase): amarra a compra à
 * conta, e o servidor recusa o token se o dono não bater.
 */
@CapacitorPlugin(name = "CompraGoogle")
public class CompraGooglePlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient cliente;
    private PluginCall chamadaCompra;

    @Override
    public void load() {
        cliente = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    private void conectado(PluginCall call, Runnable acao) {
        if (cliente.isReady()) {
            acao.run();
            return;
        }
        cliente.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) acao.run();
                else call.reject("A Google Play não está disponível agora.");
            }

            @Override
            public void onBillingServiceDisconnected() {}
        });
    }

    private void buscarProdutos(List<String> ids, PluginCall call, ProdutosListener ok) {
        List<QueryProductDetailsParams.Product> lista = new ArrayList<>();
        for (String id : ids) {
            lista.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(lista).build();
        cliente.queryProductDetailsAsync(params, (resultado, consulta) -> {
            if (resultado.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                call.reject("Não foi possível carregar os planos agora.");
                return;
            }
            ok.pronto(consulta.getProductDetailsList());
        });
    }

    private interface ProdutosListener {
        void pronto(List<ProductDetails> produtos);
    }

    @PluginMethod
    public void produtos(PluginCall call) {
        List<String> ids;
        try {
            ids = call.getArray("ids", new JSArray()).toList();
        } catch (JSONException e) {
            call.reject("Lista de planos inválida.");
            return;
        }
        final List<String> idsFinal = ids;
        conectado(call, () -> buscarProdutos(idsFinal, call, produtos -> {
            JSArray saida = new JSArray();
            for (ProductDetails p : produtos) {
                ProductDetails.OneTimePurchaseOfferDetails oferta = p.getOneTimePurchaseOfferDetails();
                JSObject o = new JSObject();
                o.put("id", p.getProductId());
                o.put("titulo", p.getName());
                o.put("descricao", p.getDescription());
                o.put("preco", oferta != null ? oferta.getFormattedPrice() : "");
                o.put("micros", oferta != null ? oferta.getPriceAmountMicros() : 0);
                saida.put(o);
            }
            JSObject r = new JSObject();
            r.put("produtos", saida);
            call.resolve(r);
        }));
    }

    @PluginMethod
    public void comprar(PluginCall call) {
        String id = call.getString("id");
        String conta = call.getString("conta");
        if (id == null || conta == null) {
            call.reject("Dados da compra inválidos.");
            return;
        }
        if (chamadaCompra != null) {
            call.reject("Já existe uma compra em andamento.");
            return;
        }
        conectado(call, () -> buscarProdutos(Collections.singletonList(id), call, produtos -> {
            if (produtos.isEmpty()) {
                call.reject("Este plano não está disponível agora.");
                return;
            }
            BillingFlowParams fluxo = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(produtos.get(0)).build()))
                .setObfuscatedAccountId(conta)
                .build();
            chamadaCompra = call;
            getActivity().runOnUiThread(() -> {
                BillingResult r = cliente.launchBillingFlow(getActivity(), fluxo);
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK && chamadaCompra != null) {
                    chamadaCompra.reject("Não foi possível abrir a compra agora.");
                    chamadaCompra = null;
                }
            });
        }));
    }

    private JSObject paraJS(Purchase p) {
        JSObject o = new JSObject();
        o.put("token", p.getPurchaseToken());
        o.put("produtoId", p.getProducts().isEmpty() ? "" : p.getProducts().get(0));
        o.put("transacaoId", p.getOrderId() != null ? p.getOrderId() : p.getPurchaseToken());
        return o;
    }

    @Override
    public void onPurchasesUpdated(BillingResult resultado, List<Purchase> compras) {
        PluginCall call = chamadaCompra;
        chamadaCompra = null;
        int codigo = resultado.getResponseCode();

        if (call == null) {
            // Compra concluída fora do fluxo (ex.: pagamento pendente aprovado
            // depois): o site escuta "transacao" e manda ao servidor.
            if (codigo == BillingClient.BillingResponseCode.OK && compras != null) {
                for (Purchase p : compras) {
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) notifyListeners("transacao", paraJS(p));
                }
            }
            return;
        }

        if (codigo == BillingClient.BillingResponseCode.USER_CANCELED) {
            JSObject r = new JSObject();
            r.put("status", "cancelado");
            call.resolve(r);
            return;
        }
        if (codigo != BillingClient.BillingResponseCode.OK || compras == null || compras.isEmpty()) {
            call.reject("Não foi possível concluir a compra agora.");
            return;
        }
        Purchase p = compras.get(0);
        if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            JSObject r = new JSObject();
            r.put("status", "pendente");
            call.resolve(r);
            return;
        }
        JSObject r = paraJS(p);
        r.put("status", "comprado");
        call.resolve(r);
    }

    // Compras pagas e ainda não consumidas (o servidor consome ao registrar).
    @PluginMethod
    public void pendentes(PluginCall call) {
        conectado(call, () -> cliente.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (resultado, compras) -> {
                JSArray lista = new JSArray();
                if (resultado.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (Purchase p : compras) {
                        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) lista.put(paraJS(p));
                    }
                }
                JSObject r = new JSObject();
                r.put("transacoes", lista);
                call.resolve(r);
            }));
    }
}
