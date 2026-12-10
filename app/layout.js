import './globals.css';
import { Rajdhani, Inter } from 'next/font/google';

const head = Rajdhani({ subsets: ['latin'], weight: ['600', '700'], variable: '--f-head' });
const body = Inter({ subsets: ['latin', 'cyrillic'], variable: '--f-body' });

export const metadata = {
  title: 'Стратбук CS2',
  description: 'Командный стратбук: раскидки гранат и стратегии по картам',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${head.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
