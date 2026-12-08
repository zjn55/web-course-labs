import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TodoPage from './pages/TodoPage';
import NotFoundPage from './pages/NotFoundPage';

// 导航高亮：NavLink 会把 isActive 交给我们，激活时补一个 is-active
const navClass = ({ isActive }: { isActive: boolean }): string =>
  isActive ? 'nav-link is-active' : 'nav-link';

// App：只做两件事 —— 套一层 BrowserRouter，把三个路径映射到三个页面。
// 业务组件（TodoForm / TodoList / TodoItem）一个都没动。
export default function App() {
  return (
    <BrowserRouter>
      <header className="topbar">
        <span className="brand">待办清单 · V4.0 RC</span>
        <nav className="nav">
          <NavLink to="/" end className={navClass}>
            首页
          </NavLink>
          <NavLink to="/todos" className={navClass}>
            待办清单
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/todos" element={<TodoPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
