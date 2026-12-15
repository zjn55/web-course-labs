import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// V5.0：新增两处与"上线"直接相关的配置
// 1) server.proxy：开发环境的 /api 由 Vite 开发服务器转发到本机 Mock API（127.0.0.1:8787）。
//    proxy 只活在 dev server 里，build 之后没有 Node 进程 —— 这正是生产不能照抄开发配置的原因。
// 2) base：部署到 GitHub Pages 这种子路径时用 VITE_BASE=/web-course-labs/ 覆盖，默认 '/'。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    base: env.VITE_BASE ?? '/',
    plugins: [react()],
    server: {
      port: 5175,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4175,
    },
  };
});
