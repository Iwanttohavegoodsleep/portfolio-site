import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative paths: works at github.io/portfolio-site/ and at a custom domain
  plugins: [react()],
})
