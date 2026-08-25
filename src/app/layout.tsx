import type { Metadata } from "next";
import { Inter, Outfit } from 'next/font/google';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import AppThemeProvider from '@/theme/ThemeProvider';
import "./globals.css";

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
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
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        <AntdRegistry>
          <AppRouterCacheProvider>
            <AppThemeProvider>
              {children}
            </AppThemeProvider>
          </AppRouterCacheProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
