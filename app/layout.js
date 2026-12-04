import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600"], variable: "--font-plex",
});
export const metadata = { title: "ZevFinance", description: "Орлого, зарлага, санхүүгийн тайлан" };

export default function RootLayout({ children }) {
  return (
    <html lang="mn" className={plex.variable}>
      <body>{children}</body>
    </html>
  );
}
