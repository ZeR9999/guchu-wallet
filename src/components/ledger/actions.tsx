import { createContext, useContext } from "react";
import type { Kind } from "@/lib/ledger/model";

export type Actions = {
  openTx: (kind?: Kind, id?: string) => void;
  openAsset: (id?: string) => void;
  openCash: () => void;
};

const ActionsContext = createContext<Actions | null>(null);

export const ActionsProvider = ActionsContext.Provider;

export function useActions(): Actions {
  const value = useContext(ActionsContext);
  if (!value) throw new Error("账本操作尚未就绪");
  return value;
}
