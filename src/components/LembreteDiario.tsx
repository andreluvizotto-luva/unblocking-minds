"use client";

import React, { useEffect, useState } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Card, SectionHeading } from "@/components/ui";

// Lembrete diário de prática, só no app das lojas (o perfil só monta este
// bloco quando useAppNativo() é verdadeiro). É notificação LOCAL: agendada
// no próprio aparelho, sem servidor, sem token de push e sem dado saindo do
// celular. Também é parte do que faz o app ser mais que "o site embrulhado"
// para a revisão da Apple (diretriz 4.2).
//
// Agendamento inexato de propósito: alarme exato exige a permissão
// SCHEDULE_EXACT_ALARM, que a Google Play restringe a apps de despertador e
// agenda. Um lembrete de estudo chegar alguns minutos depois não faz falta.
const CHAVE = "lembrete-diario";
const ID_NOTIFICACAO = 7001;

type Pref = { ligado: boolean; hora: string };

function lerPref(): Pref {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE) || "");
    if (typeof p?.ligado === "boolean" && /^\d{2}:\d{2}$/.test(p?.hora)) return p;
  } catch {}
  return { ligado: false, hora: "19:00" };
}

async function agendar(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  await LocalNotifications.cancel({ notifications: [{ id: ID_NOTIFICACAO }] });
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID_NOTIFICACAO,
        title: "Hora de praticar inglês",
        body: "Sua aula de hoje está esperando. Bastam alguns minutos.",
        schedule: { on: { hour: h, minute: m }, allowWhileIdle: true },
      },
    ],
  });
}

export function LembreteDiario() {
  const [pref, setPref] = useState<Pref>({ ligado: false, hora: "19:00" });
  const [msg, setMsg] = useState("");

  useEffect(() => setPref(lerPref()), []);

  async function salvar(nova: Pref) {
    setMsg("");
    try {
      if (nova.ligado) {
        const perm = await LocalNotifications.requestPermissions();
        if (perm.display !== "granted") {
          setMsg("Libere as notificações do +Unblocking nos ajustes do celular para receber o lembrete.");
          nova = { ...nova, ligado: false };
        } else {
          await agendar(nova.hora);
        }
      } else {
        await LocalNotifications.cancel({ notifications: [{ id: ID_NOTIFICACAO }] });
      }
      setPref(nova);
      localStorage.setItem(CHAVE, JSON.stringify(nova));
    } catch {
      setMsg("Não foi possível ajustar o lembrete agora.");
    }
  }

  return (
    <Card style={{ marginBottom: 14 }}>
      <SectionHeading>Lembrete diário</SectionHeading>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={pref.ligado} onChange={(e) => salvar({ ...pref, ligado: e.target.checked })} />
          Me lembrar de praticar todo dia
        </label>
        <input
          type="time"
          value={pref.hora}
          disabled={!pref.ligado}
          onChange={(e) => e.target.value && salvar({ ...pref, hora: e.target.value })}
          aria-label="Horário do lembrete"
          style={{ border: "1px solid var(--line)", borderRadius: 3, padding: "6px 10px", fontSize: 14, background: "#fbf8f1" }}
        />
      </div>
      {msg && <div style={{ fontSize: 12.5, color: "var(--coral)", marginTop: 8 }}>{msg}</div>}
    </Card>
  );
}
