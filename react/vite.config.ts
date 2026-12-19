import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' keeps asset paths relative, so the build works at the site root
// (mosfeqanik.github.io) or in a sub-folder.
export default defineConfig({
  plugins: [react()],
  base: './',
})
