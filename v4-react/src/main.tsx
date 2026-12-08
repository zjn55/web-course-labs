import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './components/ThemeContext';
import './style.css';

// V4.0 RC：入口只挂载 App。
// ThemeProvider 必须留在 App（也就是 BrowserRouter）外层 —— 主题 state 只有这一份，
// 路由怎么切都不会让 Provider 重新挂载，所以主题天然跨页保持。
const container = document.body;
createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
