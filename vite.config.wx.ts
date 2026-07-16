import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';

export default defineConfig({
  build: {
    outDir: 'dist-wx',
    emptyOutDir: true,
    minify: false,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'src/main.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
        format: 'cjs',
      },
      // 排除第三方大库（比如已经通过 script/require 加载的 pixi.js），但这个项目里 pixi 是通过 window.PIXI 访问的，并不直接打包它，打包的是 ts 源码，所以没问题
    },
  },
  plugins: [
    {
      name: 'copy-wx-assets',
      closeBundle() {
        const filesToCopy = [
          'game.js',
          'game.json',
          'project.config.json',
          'weapp-adapter.js',
        ];
        filesToCopy.forEach((file) => {
          const src = resolve(__dirname, file);
          const dest = resolve(__dirname, 'dist-wx', file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
            console.log(`Copied ${file} to dist-wx`);
          }
        });
      },
    },
  ],
});
