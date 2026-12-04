import { cookies } from "next/headers";
import { Onest } from "next/font/google";
import { THEME_COOKIE, isDark } from "@/lib/theme";
import "./globals.css";

const onest = Onest({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600", "700"], variable: "--font-onest",
});
export const metadata = { title: "Санхүү", description: "Орлого, зарлага, санхүүгийн тайлан" };

export default async function RootLayout({ children }) {
  const dark = isDark((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="mn" className={`${onest.variable}${dark ? " dark" : ""}`}>
      <body>{children}</body>
    </html>
  );
}
