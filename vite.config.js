import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// main.jsx é só o arrinque (carga o dicionario do idioma e despois boot.jsx).
// Este complemento engade un <link rel="modulepreload"> do anaco de boot.jsx en index.html
// para que o navegador o descargue á vez ca main e non despois.
function preloadBoot() {
  return {
    name: 'xogun-preload-boot',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const chunk = ctx.bundle && Object.values(ctx.bundle).find(c => c.type === 'chunk' && c.isDynamicEntry && c.name === 'boot')
        if (!chunk) return html
        return [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + chunk.fileName }, injectTo: 'head' }]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadBoot()],
})
