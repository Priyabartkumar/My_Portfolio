import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    // The 3D stack is deliberately one large lazy chunk — it is never on the
    // critical path, so the default 500 kB warning is noise here.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Split the 3D stack out of the entry chunk so the hero paints first.
        manualChunks(id: string) {
          const path = id.split('\\').join('/')
          if (!path.includes('node_modules')) return
          if (path.includes('node_modules/three/')) return 'three'
          if (path.includes('@react-three')) return 'r3f'
          if (path.includes('node_modules/postprocessing/')) return 'post'
          if (path.includes('node_modules/gsap/')) return 'gsap'
        },
      },
    },
  },
})
