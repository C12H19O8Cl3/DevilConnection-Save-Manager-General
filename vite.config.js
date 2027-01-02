import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const singleFile = mode === 'singlefile';

  return {
    // 相对 base：构建产物放在 GitHub Pages 子路径或任意静态服务器目录下都能正确解析资源
    base: './',
    plugins: [vue(), ...(singleFile ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    define: {
      __VUE_OPTIONS_API__: true,
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    },
    ...(singleFile ? {
      build: {
        outDir: 'dist-singlefile',
        emptyOutDir: true,
      },
    } : {}),
  };
});
