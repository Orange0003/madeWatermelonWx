import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';

export default defineConfig({
  define: {
    __APP_BASE__: JSON.stringify(''),
  },
  build: {
    outDir: 'dist-wx',
    emptyOutDir: false,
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
      // 排除第三方大库（比如已经通过 script/require 加载 of pixi.js）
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

        // 将 sounds 拷贝到分包 sub_resources 目录下
        const soundsSrcDir = resolve(__dirname, 'public/sounds');
        const subResourcesDir = resolve(__dirname, 'dist-wx/sub_resources');
        const subResourcesSoundsDestDir = resolve(__dirname, 'dist-wx/sub_resources/sounds');

        if (fs.existsSync(soundsSrcDir)) {
          if (!fs.existsSync(subResourcesDir)) {
            fs.mkdirSync(subResourcesDir, { recursive: true });
          }
          if (!fs.existsSync(subResourcesSoundsDestDir)) {
            fs.mkdirSync(subResourcesSoundsDestDir, { recursive: true });
          }
          const files = fs.readdirSync(soundsSrcDir);
          files.forEach((file) => {
            const srcFile = resolve(soundsSrcDir, file);
            const destFile = resolve(subResourcesSoundsDestDir, file);
            fs.copyFileSync(srcFile, destFile);
            console.log(`Copied sound ${file} to sub_resources/sounds`);
          });

          // 微信小游戏规定分包根目录下必须有 game.js 作为入口文件
          fs.writeFileSync(resolve(subResourcesDir, 'game.js'), '// empty subpackage entry');
          console.log('Created game.js inside sub_resources');
        }
      },
    },
  ],
});

