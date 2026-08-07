"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

export function usePasskeyAvailable() {
  return useSyncExternalStore(subscribe, () => window.isSecureContext && "PublicKeyCredential" in window, () => false);
}
