import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' keeps asset paths relative, so the build works at the site root
// (mosfeqanik.github.io) or in a sub-folder.
const base = './'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  base,
  define: {
    __BUILD_YEAR__: new Date().getFullYear(),
    // Vite uses '/' here in the prerender build, which would not match the browser build.
    'import.meta.env.BASE_URL': JSON.stringify(base),
  },
  build: { copyPublicDir: !isSsrBuild },
}))
