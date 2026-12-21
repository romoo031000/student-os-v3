import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';

// Font dimuat lewat Next.js (di-host sendiri, tidak memblokir render) dan hanya satu file variabel
const manrope = Manrope({ subsets: ['latin'], display: 'swap', variable: '--font-manrope' });

export const metadata: Metadata = {
    title: 'Student OS — Academic Life, Organized',
    description: 'All-in-one student productivity workspace',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#050711' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="id" className={manrope.variable}>
            <body>{children}</body>
        </html>
    );
}