import './globals.css';
import { Rajdhani, Inter } from 'next/font/google';

const head = Rajdhani({ subsets: ['latin'], weight: ['600', '700'], variable: '--f-head' });
const body = Inter({ subsets: ['latin', 'cyrillic'], variable: '--f-body' });

export const metadata = {
  title: 'DNK — стратбук',
  description: 'Стратбук команды DNK: раскидки гранат и стратки по картам',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${head.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
