import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import TodoApp from './components/TodoApp';
import './style.css';

// V4.0：整页都由 React 接管，直接把 body 作为根容器挂载。
// 这样全项目不需要 getElementById / querySelector 去找节点，DOM 查询命中数为 0。
const container = document.body;
createRoot(container).render(
  <StrictMode>
    <TodoApp />
  </StrictMode>,
);
