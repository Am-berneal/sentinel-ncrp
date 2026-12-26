import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
  },
  // recharts (used on the System Health and Triage Dashboard charts) imports
  // react-is internally. react-is is usually only a *transitive* dependency
  // of react-dom, so on some machines/npm versions it never gets its own
  // top-level folder in node_modules, and Vite's dependency pre-bundler
  // (esbuild) fails with "Failed to resolve import 'react-is' from
  // .../recharts.js" even though everything else installed fine. Declaring
  // it here forces Vite to pre-bundle it explicitly instead of only
  // discovering it indirectly through recharts, which is what actually
  // fixes the failure — not just re-running npm install.
  optimizeDeps: {
    include: ['react-is'],
  },
})
