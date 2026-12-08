import SwiftUI
import Capacitor
import StoreKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        BridgeComPlugins()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// Registra os plugins que moram neste projeto (não vêm do npm).
// Ficam neste arquivo, que já faz parte do target, para não precisar mexer no
// project.pbxproj à mão.
class BridgeComPlugins: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(CompraApplePlugin())
    }
}

// Compra pela Apple (StoreKit 2) dos planos do +Unblocking, que no App Store
// Connect são "assinaturas não renováveis" (paga uma vez, soma dias, como no
// site). O app só compra e repassa a transação assinada pela Apple (JWS);
// quem confere a assinatura e libera os dias é o servidor
// (/api/billing/apple). A transação só é finalizada depois que o servidor
// confirma — se o app fechar no meio, ela volta em `pendentes`.
//
// O appAccountToken é o id do aluno (UUID do Supabase): amarra a compra à
// conta, e o servidor recusa a transação se o dono não bater.
@objc(CompraApplePlugin)
public class CompraApplePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CompraApplePlugin"
    public let jsName = "CompraApple"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "produtos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finalizar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pendentes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restaurar", returnType: CAPPluginReturnPromise),
    ]

    private var escutaAtualizacoes: Task<Void, Never>?

    override public func load() {
        // Compras que terminam fora do fluxo normal (ex.: "Pedir para comprar"
        // aprovado depois pelo responsável) chegam aqui; o site escuta o
        // evento "transacao" e manda ao servidor.
        escutaAtualizacoes = Task { [weak self] in
            for await resultado in Transaction.updates {
                if case .verified(let t) = resultado {
                    self?.notifyListeners("transacao", data: ["jws": resultado.jwsRepresentation, "transacaoId": String(t.id)])
                }
            }
        }
    }

    deinit { escutaAtualizacoes?.cancel() }

    @objc func produtos(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let lista = try await Product.products(for: ids)
                call.resolve(["produtos": lista.map { p in
                    ["id": p.id, "titulo": p.displayName, "descricao": p.description, "preco": p.displayPrice]
                }])
            } catch {
                call.reject("Não foi possível carregar os planos agora.")
            }
        }
    }

    @objc func comprar(_ call: CAPPluginCall) {
        guard let id = call.getString("id"),
              let contaTexto = call.getString("conta"),
              let conta = UUID(uuidString: contaTexto) else {
            call.reject("Dados da compra inválidos.")
            return
        }
        Task {
            do {
                guard let produto = try await Product.products(for: [id]).first else {
                    call.reject("Este plano não está disponível agora.")
                    return
                }
                let resultado = try await produto.purchase(options: [.appAccountToken(conta)])
                switch resultado {
                case .success(let verificacao):
                    switch verificacao {
                    case .verified(let t):
                        call.resolve(["status": "comprado", "jws": verificacao.jwsRepresentation, "transacaoId": String(t.id)])
                    case .unverified:
                        call.reject("A Apple não confirmou esta compra.")
                    }
                case .userCancelled:
                    call.resolve(["status": "cancelado"])
                case .pending:
                    call.resolve(["status": "pendente"])
                @unknown default:
                    call.resolve(["status": "cancelado"])
                }
            } catch {
                call.reject("Não foi possível concluir a compra agora.")
            }
        }
    }

    @objc func finalizar(_ call: CAPPluginCall) {
        guard let texto = call.getString("transacaoId"), let alvo = UInt64(texto) else {
            call.reject("Transação inválida.")
            return
        }
        Task {
            for await resultado in Transaction.unfinished {
                if case .verified(let t) = resultado, t.id == alvo {
                    await t.finish()
                }
            }
            call.resolve()
        }
    }

    @objc func pendentes(_ call: CAPPluginCall) {
        Task {
            var lista: [[String: String]] = []
            for await resultado in Transaction.unfinished {
                if case .verified(let t) = resultado {
                    lista.append(["jws": resultado.jwsRepresentation, "transacaoId": String(t.id)])
                }
            }
            call.resolve(["transacoes": lista])
        }
    }

    // "Restaurar compras": sincroniza com a Apple e devolve todas as
    // assinaturas não renováveis da conta Apple. O servidor ignora as que já
    // registrou, então reenviar não soma dias duas vezes.
    @objc func restaurar(_ call: CAPPluginCall) {
        Task {
            try? await AppStore.sync()
            var lista: [[String: String]] = []
            for await resultado in Transaction.all {
                if case .verified(let t) = resultado, t.productType == .nonRenewable {
                    lista.append(["jws": resultado.jwsRepresentation, "transacaoId": String(t.id)])
                }
            }
            call.resolve(["transacoes": lista])
        }
    }
}
