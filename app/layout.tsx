import './globals.css';
import type { Metadata, Viewport } from 'next';
export const metadata: Metadata = { title: 'Student OS — Academic Life, Organized', description: 'All-in-one student productivity workspace' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#050711' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="id"><body>{children}</body></html>; }
