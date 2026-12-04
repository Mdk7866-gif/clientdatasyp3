"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Request = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  resolve: (value: boolean) => void;
};

const DialogContext = createContext<{
  confirm: (options: Omit<Request, "resolve" | "confirmLabel"> & { confirmLabel?: string }) => Promise<boolean>;
  alert: (title: string, message: string) => Promise<void>;
} | null>(null);

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error("Dialog provider is missing.");
  return value;
}

export default function DialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);

  function close(value: boolean) {
    request?.resolve(value);
    setRequest(null);
  }

  return (
    <DialogContext.Provider value={{
      confirm: (options) => new Promise((resolve) => setRequest({ confirmLabel: "Confirm", ...options, resolve })),
      alert: (title, message) => new Promise((resolve) => setRequest({ title, message, confirmLabel: "OK", resolve: () => resolve() })),
    }}>
      {children}
      {request && (
        <div className="fixed inset-0 z-[80] flex items-end bg-black/40">
          <button aria-label="Dismiss" className="absolute inset-0" onClick={() => close(false)} />
          <section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="sheet-rise relative w-full rounded-t-3xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-zinc-300" />
            <h2 id="dialog-title" className="text-lg font-semibold">{request.title}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{request.message}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {request.cancelLabel !== undefined || request.confirmLabel !== "OK" ? (
                <button onClick={() => close(false)} className="h-12 rounded-xl bg-zinc-100 font-semibold">{request.cancelLabel ?? "Cancel"}</button>
              ) : null}
              <button onClick={() => close(true)} className={`h-12 rounded-xl font-semibold text-white ${request.danger ? "bg-rose-700" : "bg-teal-800"}`}>{request.confirmLabel}</button>
            </div>
          </section>
        </div>
      )}
    </DialogContext.Provider>
  );
}
