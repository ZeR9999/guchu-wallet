import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LedgerApp } from "@/components/ledger/ledger-app";
import { clampAnchor, iso, isIsoDate, parseDay, today } from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        await useLedger.persist.rehydrate();
      } catch {
        // Broken storage should not block a fresh book.
      }
      if (!live) return;
      const state = useLedger.getState();
      const nextAnchor =
        state.anchor && isIsoDate(state.anchor)
          ? iso(clampAnchor(parseDay(state.anchor)))
          : iso(today());
      if (nextAnchor !== state.anchor) state.setAnchor(nextAnchor);
      if (state.grain !== "day" && state.grain !== "week" && state.grain !== "month") {
        state.setGrain("day");
      }
      if (state.tab !== "overview" && state.tab !== "flow" && state.tab !== "vault") {
        state.setTab("overview");
      }
      setReady(true);
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!ready) {
    return (
      <main className="mx-auto min-h-dvh max-w-xl bg-paper px-4 py-8 text-ink">
        <p className="font-display text-xs tracking-widest text-muted">01 / WALLET</p>
        <h1 className="mt-2 text-2xl font-medium">孤雏的钱包</h1>
      </main>
    );
  }

  return <LedgerApp />;
}
