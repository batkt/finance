"use client";
import { useState } from "react";
import ApiForm, { Field } from "./ApiForm";
import { TYPES } from "@/lib/finance/journal";

const CREDIT = "credit";

export default function TransactionForm({ ledgers, ledgerId, accounts, today }) {
  const [type, setType] = useState("income");
  const [money, setMoney] = useState("1010");
  const spec = TYPES[type];
  const sides = [spec.debit, spec.credit];
  const canCredit = sides.includes("settle");
  const onCredit = canCredit && money === CREDIT;
  const moneyAccounts = accounts.filter((a) => a.role === "cash" || a.role === "bank");
  const hasMoney = sides.some((s) => s === "settle" || s === "money");
  const needsParty = onCredit || sides.some((s) => s === "receivable" || s === "payable");
  const values = onCredit ? { paymentMethod: CREDIT } : hasMoney ? { moneyAccount: canCredit || money !== CREDIT ? money : "1010" } : {};
  const choose = (next) => {
    setType(next);
    if (money === CREDIT) setMoney("1010");
  };
  return (
    <ApiForm url="/api/v1/transactions" values={{ type, ...values }} submit="Бүртгэх" done="Бүртгэлээ" withEventId className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Төрөл">
          <select className="field" value={type} onChange={(e) => choose(e.target.value)}>
            {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Нийт дүн (₮)" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" data-number="" required />
        <Field label="Огноо" name="date" type="date" defaultValue={today} max={today} required />
        <Field label="Систем">
          <select name="ledgerId" className="field" defaultValue={ledgerId} key={ledgerId}>
            {ledgers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
        {hasMoney && (
          <Field label={type === "transfer" ? "Аль данснаас" : "Касс, банк"}>
            <select className="field" value={money} onChange={(e) => setMoney(e.target.value)}>
              {moneyAccounts.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
              {canCredit && <option value={CREDIT}>Зээлээр</option>}
            </select>
          </Field>
        )}
        {type === "transfer" && (
          <Field label="Аль данс руу">
            <select name="targetAccount" className="field" defaultValue="1020">
              {moneyAccounts.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
            </select>
          </Field>
        )}
        {spec.category && (
          <Field label="Ангилал">
            <select name="category" className="field" key={spec.category}>
              {accounts.filter((a) => a.role === spec.category).map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
            </select>
          </Field>
        )}
        <Field label={needsParty ? "Харилцагч" : "Харилцагч (заавал биш)"} name="counterparty" maxLength={150} required={needsParty} />
        <Field label="Тайлбар (заавал биш)" name="description" maxLength={500} />
      </div>
    </ApiForm>
  );
}
