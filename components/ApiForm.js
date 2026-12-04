"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export async function callApi(url, method, body) {
  let res;
  try {
    res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Сервертэй холбогдсонгүй. Сүлжээгээ шалгаад дахин оролдоно уу");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Алдаа гарлаа");
  return data;
}

/**
 * Маягтыг JSON болгож илгээнэ. Тоон талбарт data-number, олон сонголттойд data-list.
 * withEventId: хариу ирэхгүй тасраад дахин дарахад давхар бүртгэхгүй.
 */
export default function ApiForm({ url, values, submit, done, redirectTo, withEventId, className, wide, children }) {
  const router = useRouter();
  const eventId = useRef(null);
  const [state, setState] = useState({});

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = { ...values };
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.dataset.list !== undefined) {
        body[el.name] ||= [];
        if (el.checked) body[el.name].push(el.value);
      } else body[el.name] = el.dataset.number !== undefined ? Number(el.value) : el.value;
    }
    if (withEventId) body.eventId = eventId.current ||= `WEB-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    setState({ busy: true });
    try {
      await callApi(url, "POST", body);
      eventId.current = null;
      if (redirectTo) return window.location.assign(redirectTo);
      // form.reset() нь сонголтуудыг React төлөвөөс нь зөрүүлдэг тул зөвхөн бичсэн утгыг цэвэрлэнэ
      for (const el of form.elements) if (["text", "number", "email", "password"].includes(el.type)) el.value = "";
      setState({ ok: done });
      router.refresh();
    } catch (err) {
      setState({ error: err.message });
    }
  }
  return (
    // Талбар өөрчлөгдвөл шинэ гүйлгээ гэж үзнэ
    <form onSubmit={onSubmit} onChange={() => (eventId.current = null)} className={className}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className={`btn ${wide ? "w-full" : ""}`} disabled={state.busy}>{state.busy ? "Түр хүлээнэ үү" : submit}</button>
        <p role="status" className={state.error ? "text-destructive" : "text-positive"}>{state.error || state.ok}</p>
      </div>
    </form>
  );
}

export function Field({ label, children, ...props }) {
  return (
    <label className="block text-sm font-medium">
      <span className="mb-1.5 block text-muted-foreground">{label}</span>
      {children || <input className="field" {...props} />}
    </label>
  );
}
