import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const isGhPages = process.env.GITHUB_PAGES === '1'

// https://vite.dev/config/
export default defineConfig({
  base: isGhPages ? '/mas-lecourbe-onboarding/' : '/',
  plugins: [react()],
})
