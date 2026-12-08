"use client";

import { useSyncExternalStore } from "react";
import { isAppNativo, isAppNativoIOS } from "./app-nativo";

// Hooks para componentes de cliente. No servidor (e na hidratação) devolvem
// false, e o React troca para o valor real logo depois, sem erro de
// hidratação — por isso useSyncExternalStore e não useState(isAppNativo).
const nada = () => () => {};

export function useAppNativo(): boolean {
  return useSyncExternalStore(nada, isAppNativo, () => false);
}

export function useAppNativoIOS(): boolean {
  return useSyncExternalStore(nada, isAppNativoIOS, () => false);
}
