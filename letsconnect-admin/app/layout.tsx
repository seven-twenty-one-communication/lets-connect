import type { Metadata } from 'next';
import React from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'LetsConnect Admin Portal',
  description:
    'Host approvals, dynamic rate control, moderation, users, and financial ledger dashboard for LetsConnect',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0D081A] text-slate-100 min-h-screen antialiased selection:bg-[#E11D74] selection:text-white">
        {children}
      </body>
    </html>
  );
}
