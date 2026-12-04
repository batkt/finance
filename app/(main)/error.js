"use client";
export default function ErrorPage({ reset }) {
  return (
    <div className="space-y-3">
      <h1>Хуудсыг ачаалж чадсангүй</h1>
      <p>Баазын холболт тасарсан байж магадгүй.</p>
      <button className="btn" onClick={reset}>Дахин ачаалах</button>
    </div>
  );
}
