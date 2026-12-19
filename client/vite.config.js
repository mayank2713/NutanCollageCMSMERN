import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const publicUploadsDirectory = resolve(
  fileURLToPath(new URL('.', import.meta.url)),
  'public',
  'uploads',
)

function serveBundledUpload(request) {
  let pathname
  try {
    pathname = decodeURIComponent(request.url.split('?')[0])
  } catch {
    return
  }

  if (!pathname.startsWith('/uploads/')) return

  const assetPath = resolve(publicUploadsDirectory, pathname.slice('/uploads/'.length))
  if (
    assetPath.startsWith(`${publicUploadsDirectory}${sep}`) &&
    existsSync(assetPath)
  ) {
    return request.url
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'lucide-icons',
              test: /node_modules[\\/]lucide-react[\\/]dist[\\/]esm[\\/](?:icons[\\/]|createLucideIcon\.js$)/,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        bypass: serveBundledUpload,
      },
    },
  },
})
