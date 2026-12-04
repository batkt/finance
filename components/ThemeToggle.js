"use client";
import Icon from "./Icons";
import { THEME_COOKIE } from "@/lib/theme";

// Сервер cookie-г уншиж <html class="dark"> тавьдаг тул ачаалахад анивчихгүй
export default function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    document.cookie = `${THEME_COOKIE}=${dark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  }
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="Өнгөний горим солих" title="Өнгөний горим солих">
      <span className="dark:hidden"><Icon name="moon" /></span>
      <span className="hidden dark:inline"><Icon name="sun" /></span>
    </button>
  );
}
