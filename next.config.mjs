// BASE_PATH puts the site under a folder, such as /edge-predictor-web
const basePath = process.env.BASE_PATH ?? ''

/** @type {import('next').NextConfig} */
export default {
  devIndicators: false,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC_EXPORT: process.env.STATIC_EXPORT ?? '' },
  // STATIC_EXPORT=1 writes plain files to out/ for any static host
  ...(process.env.STATIC_EXPORT && { output: 'export', trailingSlash: true }),
}
