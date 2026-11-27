import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  isAsset,
  isTx,
  type Asset,
  type Grain,
  type Tab,
  type Tx,
} from "@/lib/ledger/model";

type TxInput = Omit<Tx, "id" | "createdAt">;
type AssetInput = Omit<Asset, "id" | "createdAt">;

type LedgerState = {
  txs: Tx[];
  assets: Asset[];
  openingCash: number;
  grain: Grain;
  anchor: string;
  tab: Tab;
  setTab: (tab: Tab) => void;
  setGrain: (grain: Grain) => void;
  setAnchor: (anchor: string) => void;
  setOpeningCash: (cents: number) => void;
  addTx: (input: TxInput) => void;
  updateTx: (id: string, input: TxInput) => void;
  removeTx: (id: string) => void;
  addAsset: (input: AssetInput) => void;
  updateAsset: (id: string, input: AssetInput) => void;
  removeAsset: (id: string) => void;
};

function uid(): string {
  return crypto.randomUUID();
}

export const useLedger = create<LedgerState>()(
  persist(
    (set) => ({
      txs: [],
      assets: [],
      openingCash: 0,
      grain: "day",
      anchor: "",
      tab: "overview",
      setTab: (tab) => set({ tab }),
      setGrain: (grain) => set({ grain }),
      setAnchor: (anchor) => set({ anchor }),
      setOpeningCash: (openingCash) => set({ openingCash }),
      addTx: (input) =>
        set((state) => ({
          txs: [{ ...input, id: uid(), createdAt: Date.now() }, ...state.txs],
        })),
      updateTx: (id, input) =>
        set((state) => ({
          txs: state.txs.map((tx) => (tx.id === id ? { ...tx, ...input } : tx)),
        })),
      removeTx: (id) => set((state) => ({ txs: state.txs.filter((tx) => tx.id !== id) })),
      addAsset: (input) =>
        set((state) => ({
          assets: [{ ...input, id: uid(), createdAt: Date.now() }, ...state.assets],
        })),
      updateAsset: (id, input) =>
        set((state) => ({
          assets: state.assets.map((asset) => (asset.id === id ? { ...asset, ...input } : asset)),
        })),
      removeAsset: (id) =>
        set((state) => ({ assets: state.assets.filter((asset) => asset.id !== id) })),
    }),
    {
      name: "mozhang-ledger-v1",
      skipHydration: true,
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<LedgerState>;
        const grain = saved.grain === "week" || saved.grain === "month" ? saved.grain : "day";
        const tab = saved.tab === "flow" || saved.tab === "vault" ? saved.tab : "overview";
        const openingCash =
          typeof saved.openingCash === "number" && Number.isInteger(saved.openingCash)
            ? saved.openingCash
            : 0;
        return {
          ...current,
          txs: Array.isArray(saved.txs) ? saved.txs.filter(isTx) : [],
          assets: Array.isArray(saved.assets) ? saved.assets.filter(isAsset) : [],
          openingCash,
          grain,
          anchor: typeof saved.anchor === "string" ? saved.anchor : "",
          tab,
        };
      },
    },
  ),
);
