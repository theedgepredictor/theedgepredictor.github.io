import Layout from '@/components/Layout'
import { FeedProvider } from '@/lib/data'
import theme from '@/themes/broadcast'
import './globals.css'

export const metadata = { title: 'The Edge Predictor' }

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <style dangerouslySetInnerHTML={{ __html: `:root {${theme.css}}` }} />
      </head>
      <body>
        <FeedProvider><Layout>{children}</Layout></FeedProvider>
      </body>
    </html>
  )
}
