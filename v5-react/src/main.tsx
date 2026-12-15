import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './components/ThemeContext';
import './style.css';

// V5.0 的关键差别：请求的"后端"在开发与生产是两套
// 开发：真 HTTP —— 页面 fetch('/api/todos') → Vite dev server 的 proxy → mock/server.mjs（另一个进程）
// 生产：静态托管没有 Node 进程，proxy 失效 —— 由 Service Worker（MSW）在网络层拦住 /api/* 并回放响应
// 这条启动逻辑必须先于渲染完成，否则首屏那次 fetch 会打到真实服务器（然后 404）。
async function startMockIfProduction(): Promise<void> {
  if (!import.meta.env.PROD) {
    return;
  }
  const { worker } = await import('./mock/browser');
  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledRequest: 'bypass',
  });
}

async function bootstrap(): Promise<void> {
  try {
    await startMockIfProduction();
  } catch (error: unknown) {
    // Mock 起不来不该让整页白屏：让它照常渲染，错误会通过三态显示在界面上
    console.error('[mock] 启动失败', error);
  }

  const container = document.body;
  createRoot(container).render(
    <StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </StrictMode>,
  );
}

void bootstrap();
