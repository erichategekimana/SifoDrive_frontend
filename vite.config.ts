import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function platformConfigPlugin(): Plugin {
  const configPath = path.resolve(__dirname, 'public/platform-config.json')
  const uploadsDir = path.resolve(__dirname, 'public/uploads/school-program')

  return {
    name: 'platform-config-plugin',
    configureServer(server) {
      server.middlewares.use('/platform-media-upload', (req, res, next) => {
        if (req.method === 'POST') {
          let body = ''
          req.on('data', chunk => { body += chunk })
          req.on('end', () => {
            try {
              const { filename, dataUrl } = JSON.parse(body)
              if (!filename || !dataUrl) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Missing filename or dataUrl' }))
                return
              }
              if (!fs.existsSync(uploadsDir)) {
                fs.mkdirSync(uploadsDir, { recursive: true })
              }
              const matches = dataUrl.match(/^data:([A-Za-z0-9-+/.;=]+);base64,(.+)$/)
              if (!matches || matches.length !== 3) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Invalid data URL format' }))
                return
              }
              const buffer = Buffer.from(matches[2], 'base64')
              const ext = path.extname(filename) || '.bin'
              const base = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
              const safeName = `${Date.now()}_${base}${ext}`
              const targetPath = path.join(uploadsDir, safeName)
              fs.writeFileSync(targetPath, buffer)

              const publicUrl = `/uploads/school-program/${safeName}`
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, url: publicUrl, filename: safeName, size: buffer.length }))
            } catch {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Failed to write uploaded media' }))
            }
          })
          return
        }
        next()
      })

      server.middlewares.use('/platform-settings-sync', (req, res, next) => {
        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
          res.setHeader('Pragma', 'no-cache')
          res.setHeader('Expires', '0')
          if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf-8')
            res.end(data)
          } else {
            res.end(JSON.stringify({}))
          }
          return
        }
        if (req.method === 'POST') {
          let body = ''
          req.on('data', chunk => { body += chunk })
          req.on('end', () => {
            try {
              // Automatically extract any large inline base64 data URLs to static files
              let finalBody = body
              try {
                const parsed = JSON.parse(body)
                const extractInlineDataUrl = (val: unknown, prefix: string): unknown => {
                  if (typeof val === 'string' && val.startsWith('data:') && val.length > 32768) {
                    const m = val.match(/^data:([A-Za-z0-9-+/.;=]+);base64,(.+)$/)
                    if (m && m.length === 3) {
                      if (!fs.existsSync(uploadsDir)) {
                        fs.mkdirSync(uploadsDir, { recursive: true })
                      }
                      const mime = m[1]
                      const ext = mime.includes('mp4') ? '.mp4' : mime.includes('webm') ? '.webm' : mime.includes('png') ? '.png' : mime.includes('webp') ? '.webp' : '.jpg'
                      const safeName = `${prefix}_${Date.now()}${ext}`
                      fs.writeFileSync(path.join(uploadsDir, safeName), Buffer.from(m[2], 'base64'))
                      return `/uploads/school-program/${safeName}`
                    }
                  }
                  return val
                }
                if (parsed?.publicSchoolProgram) {
                  parsed.publicSchoolProgram.videoUrl = extractInlineDataUrl(parsed.publicSchoolProgram.videoUrl, 'school_video')
                  parsed.publicSchoolProgram.videoPosterUrl = extractInlineDataUrl(parsed.publicSchoolProgram.videoPosterUrl, 'school_poster')
                  parsed.publicSchoolProgram.imageBgUrl = extractInlineDataUrl(parsed.publicSchoolProgram.imageBgUrl, 'school_bg')
                }
                if (parsed?.publicBackground) {
                  parsed.publicBackground.imageDataUrl = extractInlineDataUrl(parsed.publicBackground.imageDataUrl, 'public_bg')
                }
                finalBody = JSON.stringify(parsed, null, 2)
              } catch {
                // Keep raw body if JSON parse fails
              }
              fs.writeFileSync(configPath, finalBody, 'utf-8')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true }))
            } catch {
              res.statusCode = 500
              res.end(JSON.stringify({ error: 'Failed to write config' }))
            }
          })
          return
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), platformConfigPlugin()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    port: 3000,
    watch: {
      usePolling: true,
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      '/media': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router-dom')) {
            return 'vendor-react'
          }
        },
      },
    },
  },
})

