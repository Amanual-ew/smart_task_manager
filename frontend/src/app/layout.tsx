import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'TradeEthiopia Smart Task Manager',
  description:
    'Personal productivity platform with OTP authentication, categories, subtasks, date-based views, and automated email reminders.',
  icons: {
    icon: '/logoofTethiopia.png',
    shortcut: '/logoofTethiopia.png',
    apple: '/logoofTethiopia.png',
  },
  openGraph: {
    title: 'TradeEthiopia Smart Task Manager',
    description:
      'Personal productivity platform with OTP authentication, categories, subtasks, date-based views, and automated email reminders.',
    images: ['/logoofTethiopia.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
