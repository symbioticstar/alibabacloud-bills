import type { Metadata } from "next";
import "./globals.css";
import { CredentialProvider } from "@/lib/credential-context";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "阿里云账单查询",
  description:
    "通过官方开发工具包查询现金券、资源包与实例账单。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <CredentialProvider>
          {children}
        </CredentialProvider>
        <Toaster />
      </body>
    </html>
  );
}
