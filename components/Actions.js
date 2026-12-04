"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi } from "./ApiForm";

export function VoidButton({ id, ledgerId }) {
  const router = useRouter();
  async function onClick() {
    const reason = window.prompt("Хүчингүй болгох шалтгаан");
    if (!reason?.trim()) return;
    try {
      await callApi(`/api/v1/transactions/${id}/void`, "POST", { ledgerId, reason });
      router.refresh();
    } catch (err) {
      window.alert(err.message);
    }
  }
  return <button className="btn-quiet h-8 text-xs" onClick={onClick}>Хүчингүй болгох</button>;
}

export function TokenControls({ ledgerId, tokens }) {
  const router = useRouter();
  const [state, setState] = useState({});
  const run = (fn) => async () => {
    try {
      setState((await fn()) || {});
      router.refresh();
    } catch (err) {
      setState({ error: err.message });
    }
  };
  const create = run(() => callApi("/api/v1/tokens", "POST", { ledgerId }));
  const revoke = (t) => run(async () => {
    if (!window.confirm("Энэ токеныг ашигладаг систем гүйлгээ илгээж чадахгүй болно. Цуцлах уу?")) return;
    await callApi(`/api/v1/tokens/${t.id}`, "DELETE", {});
  });
  return (
    <div className="space-y-2">
      {tokens.map((t) => (
        <p key={t.id} className="flex items-center gap-3">
          {t.created}-нд үүсгэсэн токен <button className="btn-quiet" onClick={revoke(t)}>Цуцлах</button>
        </p>
      ))}
      <button className="btn-quiet" onClick={create}>Токен үүсгэх</button>
      {state.token && (
        <p className="bg-muted p-3 break-all">Одоо хуулж аваарай, дахин харагдахгүй: <code className="select-all">{state.token}</code></p>
      )}
      {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
    </div>
  );
}

export const PrintButton = () => <button type="button" className="btn-quiet h-10" onClick={() => window.print()}>Хэвлэх</button>;

export function DisconnectButton({ ledgerId }) {
  const router = useRouter();
  async function onClick() {
    if (!window.confirm("Өдөр тутмын таталт зогсоно. Бүртгэсэн гүйлгээ үлдэнэ. Салгах уу?")) return;
    try {
      await callApi("/api/v1/sources", "DELETE", { ledgerId });
      router.refresh();
    } catch (err) {
      window.alert(err.message);
    }
  }
  return <button type="button" className="btn-quiet" onClick={onClick}>Зогсоолыг салгах</button>;
}
