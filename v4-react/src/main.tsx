import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import TodoApp from './components/TodoApp';
import { ThemeProvider } from './components/ThemeContext';
import './style.css';

// V4.0：整页都由 React 接管，直接把 body 作为根容器挂载。
// 这样全项目不需要 getElementById / querySelector 去找节点，DOM 查询命中数为 0。
// V4.1：ThemeProvider 包在 TodoApp 外层，主题 state 只有这一份，全树通过 Context 消费
const container = document.body;
createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <TodoApp />
    </ThemeProvider>
  </StrictMode>,
);
