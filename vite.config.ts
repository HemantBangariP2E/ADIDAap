import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

const WALLET_API_TARGET =
  process.env.VITE_PROXY_WALLET_API ?? 'http://127.0.0.1:3005'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    proxy: {
      '/v2': { target: WALLET_API_TARGET, changeOrigin: true },
      '/auth': { target: WALLET_API_TARGET, changeOrigin: true },
      '/relayer': { target: WALLET_API_TARGET, changeOrigin: true },
      '/chains-and-network': { target: WALLET_API_TARGET, changeOrigin: true },
    },
  },
})
