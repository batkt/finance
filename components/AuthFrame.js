import ThemeToggle from "./ThemeToggle";

// Нэвтрэх, бүртгүүлэх, анхны тохиргооны хуудасны хүрээ: зүүн талд маягт, баруун талд графикийн хээ
const BARS = [38, 62, 45, 80, 56, 92, 70, 48, 84, 66, 74, 98];

export default function AuthFrame({ children }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col justify-between gap-10 px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-lime text-on-lime" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 17V12M12 17V7M18 17v-3" /></svg>
            </span>
            Санхүү
          </p>
          <ThemeToggle />
        </div>
        <div className="mx-auto w-full max-w-sm space-y-6">{children}</div>
        <p className="text-xs text-muted-foreground">POS, Pharma, Parkease, Rently, Turees, AmarHome-ийн нэгдсэн санхүү</p>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-[1.75rem] bg-hero p-10 text-on-hero lg:flex lg:flex-col lg:justify-between" aria-hidden="true">
        <div className="max-w-md space-y-3">
          <p className="text-4xl leading-tight font-semibold tracking-tight">Орлого, зарлага бүртгэгдэхэд тайлан өөрөө гарна</p>
          <p className="text-base opacity-75">Давхар бичилт, санхүүгийн байдал, орлого, мөнгөн гүйлгээ, өмчийн өөрчлөлтийн тайлан.</p>
        </div>
        <div className="flex h-64 items-end gap-3">
          {BARS.map((h, i) => (
            <span key={i} className={`hatch flex-1 rounded-t-xl ${i % 3 === 2 ? "bg-orange" : "bg-hero-bar/85"}`} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </main>
  );
}
