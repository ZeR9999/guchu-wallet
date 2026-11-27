import { useState, type FormEvent } from "react";
import { Field, Sheet, Button, fieldClass } from "@/components/ledger/ui";
import { cn } from "@/lib/cn";
import {
  ASSET_CATEGORIES,
  ASSET_DATE_MIN,
  RANGE_END_ISO,
  categoriesFor,
  centsToInput,
  inLedgerRange,
  isIsoDate,
  iso,
  parseDay,
  parseYuan,
  today,
  type Category,
  type Kind,
} from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";

export type Draft =
  | { type: "tx"; kind: Kind; id?: string }
  | { type: "asset"; id?: string }
  | { type: "cash" };

export function Editors({ draft, onClose }: { draft: Draft | null; onClose: () => void }) {
  return (
    <>
      {draft?.type === "tx" ? (
        <Sheet
          open
          title={draft.id ? "编辑一笔" : "记一笔"}
          description="记在具体的一天上。日期从今天到 2027 年 12 月 31 日。"
          onClose={onClose}
        >
          <TxForm key={draft.id ?? `new-${draft.kind}`} id={draft.id} initialKind={draft.kind} onClose={onClose} />
        </Sheet>
      ) : null}
      {draft?.type === "asset" ? (
        <Sheet
          open
          title={draft.id ? "编辑物品" : "添加物品"}
          description="估值计入净资产，不会自动记成收入或支出。"
          onClose={onClose}
        >
          <AssetForm key={draft.id ?? "new-asset"} id={draft.id} onClose={onClose} />
        </Sheet>
      ) : null}
      {draft?.type === "cash" ? (
        <Sheet
          open
          title="起始现金"
          description="账面现金 = 起始现金 + 全部收入 − 全部支出。它不随日期改变。"
          onClose={onClose}
        >
          <CashForm onClose={onClose} />
        </Sheet>
      ) : null}
    </>
  );
}

function TxForm({ id, initialKind, onClose }: { id?: string; initialKind: Kind; onClose: () => void }) {
  const tx = useLedger((state) => (id ? state.txs.find((item) => item.id === id) : undefined));
  const anchor = useLedger((state) => state.anchor);
  const addTx = useLedger((state) => state.addTx);
  const updateTx = useLedger((state) => state.updateTx);
  const removeTx = useLedger((state) => state.removeTx);
  const startingKind = tx?.kind ?? initialKind;
  const [kind, setKind] = useState<Kind>(startingKind);
  const [amount, setAmount] = useState(tx ? centsToInput(tx.amount) : "");
  const [category, setCategory] = useState(tx?.category ?? categoriesFor(startingKind)[0].id);
  const [date, setDate] = useState(
    tx?.date ?? (anchor && isIsoDate(anchor) && inLedgerRange(parseDay(anchor)) ? anchor : iso(today())),
  );
  const [note, setNote] = useState(tx?.note ?? "");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (id && !tx) return <p className="text-sm text-muted">这笔记账已经不在了。</p>;

  function pickKind(next: Kind) {
    setKind(next);
    const list = categoriesFor(next);
    if (!list.some((item) => item.id === category)) setCategory(list[0].id);
    setConfirming(false);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const cents = parseYuan(amount);
    if (cents === null) {
      setError("金额要大于 0，最多两位小数。");
      return;
    }
    if (!isIsoDate(date) || !inLedgerRange(parseDay(date))) {
      setError("日期要在今天和 2027 年 12 月 31 日之间。");
      return;
    }
    const input = { kind, amount: cents, category, note: note.trim().slice(0, 80), date };
    if (id) updateTx(id, input);
    else addTx(input);
    onClose();
  }

  return (
    <form className="space-y-5" onSubmit={save}>
      <div className="grid grid-cols-2 rounded-xl bg-wash p-1" role="tablist" aria-label="收入或支出">
        {(
          [
            ["income", "收入"],
            ["expense", "支出"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={kind === value}
            className={cn("h-10 text-sm", kind === value ? "bg-ink font-medium text-sheet" : "text-muted")}
            onClick={() => pickKind(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <Field label="金额" htmlFor="tx-amount">
        <input
          id="tx-amount"
          data-autofocus
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            setError("");
          }}
          className="w-full bg-transparent text-center font-display text-4xl text-ink tabular-nums outline-none"
        />
      </Field>
      <Field label="类别">
        <CategoryPicker
          categories={categoriesFor(kind)}
          value={category}
          onChange={(next) => {
            setCategory(next);
            setConfirming(false);
          }}
        />
      </Field>
      <Field label="日期" htmlFor="tx-date">
        <input
          id="tx-date"
          type="date"
          required
          min={iso(today())}
          max={RANGE_END_ISO}
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            setError("");
          }}
          className={fieldClass}
        />
      </Field>
      <Field label="备注" htmlFor="tx-note" hint="可以不填">
        <input
          id="tx-note"
          maxLength={80}
          value={note}
          placeholder="例如 午饭、十一月工资"
          onChange={(event) => setNote(event.target.value)}
          className={fieldClass}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-expense">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full">
        保存
      </Button>
      {id ? (
        <Button
          variant="quiet"
          className="w-full text-expense"
          onClick={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            removeTx(id);
            onClose();
          }}
        >
          {confirming ? "确认删除" : "删除这笔"}
        </Button>
      ) : null}
    </form>
  );
}

function AssetForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const asset = useLedger((state) => (id ? state.assets.find((item) => item.id === id) : undefined));
  const addAsset = useLedger((state) => state.addAsset);
  const updateAsset = useLedger((state) => state.updateAsset);
  const removeAsset = useLedger((state) => state.removeAsset);
  const [name, setName] = useState(asset?.name ?? "");
  const [category, setCategory] = useState(asset?.category ?? ASSET_CATEGORIES[0].id);
  const [value, setValue] = useState(asset ? centsToInput(asset.value) : "");
  const [acquiredOn, setAcquiredOn] = useState(asset?.acquiredOn ?? iso(today()));
  const [note, setNote] = useState(asset?.note ?? "");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (id && !asset) return <p className="text-sm text-muted">这件物品已经不在了。</p>;

  function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim().slice(0, 40);
    if (!trimmed) {
      setError("先写上物品名称。");
      return;
    }
    const cents = parseYuan(value);
    if (cents === null) {
      setError("估值要大于 0，最多两位小数。");
      return;
    }
    if (!isIsoDate(acquiredOn) || acquiredOn < ASSET_DATE_MIN || acquiredOn > RANGE_END_ISO) {
      setError("购入日期要在 1980 年和 2027 年末之间。");
      return;
    }
    const input = { name: trimmed, category, value: cents, acquiredOn, note: note.trim().slice(0, 80) };
    if (id) updateAsset(id, input);
    else addAsset(input);
    onClose();
  }

  return (
    <form className="space-y-5" onSubmit={save}>
      <Field label="名称" htmlFor="asset-name">
        <input
          id="asset-name"
          data-autofocus
          maxLength={40}
          value={name}
          placeholder="例如 机械表"
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          className={fieldClass}
        />
      </Field>
      <Field label="类别">
        <CategoryPicker categories={ASSET_CATEGORIES} value={category} onChange={setCategory} />
      </Field>
      <Field label="估值" htmlFor="asset-value">
        <input
          id="asset-value"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          className={fieldClass}
        />
      </Field>
      <Field label="购入日期" htmlFor="asset-date" hint="已经拥有的物品可以填过去的日期">
        <input
          id="asset-date"
          type="date"
          required
          min={ASSET_DATE_MIN}
          max={RANGE_END_ISO}
          value={acquiredOn}
          onChange={(event) => setAcquiredOn(event.target.value)}
          className={fieldClass}
        />
      </Field>
      <Field label="备注" htmlFor="asset-note" hint="可以不填">
        <input
          id="asset-note"
          maxLength={80}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={fieldClass}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-expense">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full">
        保存
      </Button>
      {id ? (
        <Button
          variant="quiet"
          className="w-full text-expense"
          onClick={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            removeAsset(id);
            onClose();
          }}
        >
          {confirming ? "确认删除" : "从资产包移除"}
        </Button>
      ) : null}
    </form>
  );
}

function CashForm({ onClose }: { onClose: () => void }) {
  const openingCash = useLedger((state) => state.openingCash);
  const setOpeningCash = useLedger((state) => state.setOpeningCash);
  const [amount, setAmount] = useState(centsToInput(openingCash));
  const [error, setError] = useState("");

  function save(event: FormEvent) {
    event.preventDefault();
    const cents = parseYuan(amount, true);
    if (cents === null) {
      setError("请输入 0 或更大的金额，最多两位小数。");
      return;
    }
    setOpeningCash(cents);
    onClose();
  }

  return (
    <form className="space-y-5" onSubmit={save}>
      <Field label="金额" htmlFor="cash-amount">
        <input
          id="cash-amount"
          data-autofocus
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            setError("");
          }}
          className="w-full bg-transparent text-center font-display text-4xl text-ink tabular-nums outline-none"
        />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-expense">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full">
        保存
      </Button>
    </form>
  );
}

function CategoryPicker({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="类别">
      {categories.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={cn("h-11 rounded-lg px-3 text-sm", selected ? "bg-ink text-sheet" : "bg-wash text-ink")}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
