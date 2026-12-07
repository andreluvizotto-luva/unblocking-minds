"use client";

import React from "react";
import { Lockup } from "@/components/ui";
import { GiftRedeem } from "@/components/GiftRedeem";

// Endereço direto do resgate: é para onde o login volta e o que vai no
// cartão e no e-mail.
export default function ResgatarPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)", color: "var(--ink-on-dark)", fontFamily: "'Work Sans', sans-serif" }}>
      <div style={{ maxWidth: 440, margin: "0 auto", padding: "28px 18px 56px" }}>
        <a href="/" style={{ textDecoration: "none" }} aria-label="+Unblocking">
          <Lockup size={22} />
        </a>
        <GiftRedeem style={{ marginTop: 28 }} />
        <p style={{ fontSize: 14, color: "var(--muted-on-dark)", textAlign: "center", marginTop: 18 }}>
          Quer dar liberdade de presente? <a href="/gift" style={{ color: "var(--mustard-bright)" }}>Comprar um cartão</a>
        </p>
      </div>
    </div>
  );
}
