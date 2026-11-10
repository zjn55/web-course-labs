import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// V4.0：加入 React 插件，让 .tsx 走 JSX 编译 + 自动运行时
export default defineConfig({
  plugins: [react()],
});
