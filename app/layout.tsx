import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Unfold — A little more you', description: 'Find your pose. Find your words. A comfortable space to express yourself.' };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html> }
