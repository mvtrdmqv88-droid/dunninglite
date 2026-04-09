import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DunningLite — Automated Payment Recovery',
  description: 'Lightweight dunning tool for subscription businesses. Recover 30–70% of failed payments automatically.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${geist.className} min-h-screen flex flex-col bg-gray-50`}>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-gray-200 bg-white py-6 mt-auto">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-500">
            <span>
              Made with{' '}
              <span className="text-red-500" aria-label="love">❤️</span>{' '}
              by{' '}
              <a
                href="https://fixitdev.com"
                className="hover:underline font-medium text-gray-700"
                target="_blank"
                rel="noopener noreferrer"
              >
                FixItDev
              </a>
            </span>
            <div className="flex gap-4">
              <a
                href="https://github.com/fixitdev/dunninglite/issues/new?template=bug_report.md&labels=bug"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Report a Bug
              </a>
              <a
                href="https://github.com/fixitdev/dunninglite/issues/new?template=feature_request.md&labels=enhancement"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Request a Feature
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
