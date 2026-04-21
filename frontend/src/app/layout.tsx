import type { Metadata } from "next";
import "./globals.css";
import { TaskRunnerClient } from "@/components/TaskRunnerClient";
export const metadata: Metadata = {
  title: "GeM AI Procurement System | Government e-Marketplace",
  description:
    "AI-Powered Government e-Marketplace Buyer Procurement System with 8 intelligent agents for automated tender drafting, vendor scanning, bid evaluation, fraud detection, and compliance auditing.",
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </head>
      <body>
        {children}
        <TaskRunnerClient />
      </body>
    </html>
  );
}
