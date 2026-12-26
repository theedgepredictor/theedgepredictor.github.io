import Layout from '@/components/Layout'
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
        <Layout>{children}</Layout>
      </body>
    </html>
  )
}
