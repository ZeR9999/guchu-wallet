import { ArrowLeftRight, BookOpen, Package } from "lucide-react";
import { useMemo, useState } from "react";
import { ActionsProvider } from "@/components/ledger/actions";
import { DateBar } from "@/components/ledger/date-bar";
import { Editors, type Draft } from "@/components/ledger/editors";
import { Flow } from "@/components/ledger/flow";
import { Overview } from "@/components/ledger/overview";
import { Button } from "@/components/ledger/ui";
import { Vault } from "@/components/ledger/vault";
import { cn } from "@/lib/cn";
import { ledgerOpen, type Kind, type Tab } from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";

const NAV: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: "overview", label: "总览", icon: BookOpen },
  { id: "flow", label: "收支", icon: ArrowLeftRight },
  { id: "vault", label: "资产", icon: Package },
];

const TITLES: Record<Tab, string> = {
  overview: "总览",
  flow: "收支",
  vault: "资产包",
};

export function LedgerApp() {
  const tab = useLedger((state) => state.tab);
  const setTab = useLedger((state) => state.setTab);
  const [draft, setDraft] = useState<Draft | null>(null);
  const open = ledgerOpen();

  const actions = useMemo(
    () => ({
      openTx: (kind: Kind = "expense", id?: string) => {
        if (id) {
          const tx = useLedger.getState().txs.find((item) => item.id === id);
          setDraft({ type: "tx", id, kind: tx?.kind ?? kind });
          return;
        }
        setDraft({ type: "tx", kind });
      },
      openAsset: (id?: string) => setDraft({ type: "asset", id }),
      openCash: () => setDraft({ type: "cash" }),
    }),
    [],
  );

  return (
    <ActionsProvider value={actions}>
      <div className="min-h-dvh text-ink">
        <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col">
          <header className="pt-safe sticky top-0 z-20 border-b border-line bg-paper px-4 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-xs tracking-widest text-muted">01 / WALLET</p>
                <h1 className="truncate text-xl font-medium tracking-tight">孤雏的钱包</h1>
                <p className="text-xs text-faint">{TITLES[tab]} · 今天至 2027 年末</p>
              </div>
              <Button
                disabled={!open && tab !== "vault"}
                onClick={() => (tab === "vault" ? actions.openAsset() : actions.openTx("expense"))}
              >
                {tab === "vault" ? "添加物品" : "记一笔"}
              </Button>
            </div>
            <div className="mt-4">
              <DateBar />
            </div>
          </header>
          <main className="pb-nav flex-1 px-4 py-5">
            <div key={tab} className="rise-in">
              {tab === "overview" ? <Overview /> : null}
              {tab === "flow" ? <Flow /> : null}
              {tab === "vault" ? <Vault /> : null}
            </div>
          </main>
        </div>
        <nav className="bottom-nav" aria-label="主导航">
          <div className="mx-auto grid h-16 max-w-xl grid-cols-3">
            {NAV.map((item) => {
              const selected = tab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 border-t-2 text-xs",
                    selected ? "border-ink font-medium text-ink" : "border-transparent text-muted",
                  )}
                  onClick={() => setTab(item.id)}
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
        <Editors draft={draft} onClose={() => setDraft(null)} />
      </div>
    </ActionsProvider>
  );
}
