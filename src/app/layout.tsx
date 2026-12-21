import type { Metadata } from "next";
import { Archivo_Black, Space_Mono, Work_Sans } from 'next/font/google';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import SidebarLayout from "@/components/templates/SidebarLayout";
import VisitorGate from "@/components/atoms/VisitorGate";
import AppThemeProvider from '@/theme/ThemeProvider';
import "./globals.css";

const archivoBlack = Archivo_Black({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-archivo-black',
  display: 'swap',
});

const workSans = Work_Sans({
  subsets: ['latin'],
  variable: '--font-work-sans',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "My Portfolio",
  description: "A premium modern portfolio built with Next.js, Ant Design, and Material UI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${archivoBlack.variable} ${workSans.variable} ${spaceMono.variable}`}>
      <body>
        <AntdRegistry>
          <AppRouterCacheProvider>
            <AppThemeProvider>
              <VisitorGate>
                <SidebarLayout>{children}</SidebarLayout>
              </VisitorGate>
            </AppThemeProvider>
          </AppRouterCacheProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
