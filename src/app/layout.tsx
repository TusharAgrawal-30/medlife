import { GeistSans } from "geist/font/sans";
import { LanguageProvider } from "@/context/LanguageContext";
import { Frame } from "@/components/Frame";
import { Toaster } from "sonner";
import "./globals.css";
export const metadata = {
  title: "MedLife • Healthcare directory",
  description:
    "Explore medicines, public healthcare schemes and pharmacy locations across India.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={GeistSans.className}>
        <LanguageProvider>
          <Frame>{children}</Frame>
          <Toaster richColors />
        </LanguageProvider>
      </body>
    </html>
  );
}
