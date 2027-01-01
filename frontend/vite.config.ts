import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')
    const target = env.WISHLY_GATEWAY_URL || 'http://127.0.0.1:8080'
    const proxy = { '/api': { target, changeOrigin: false } }
    return {
        plugins: [react()],
        resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
        server: { proxy },
        preview: { proxy },
    }
})
