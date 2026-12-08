import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TodoPage from './pages/TodoPage';
import ArchivePage from './pages/ArchivePage';
import NotFoundPage from './pages/NotFoundPage';

// 导航高亮：NavLink 会把 isActive 交给我们，激活时补一个 is-active
const navClass = ({ isActive }: { isActive: boolean }): string =>
  isActive ? 'nav-link is-active' : 'nav-link';

// App：只做两件事 —— 套一层 BrowserRouter，把路径映射到页面。
// W14 只新增了一条 /archive：ArchivePage 与 TodoPage 共用 useTodos，
// 但各自持有独立 state，用两个页面来验证"逻辑复用不等于状态共享"。
export default function App() {
  return (
    <BrowserRouter>
      <header className="topbar">
        <span className="brand">待办清单 · V4.0</span>
        <nav className="nav">
          <NavLink to="/" end className={navClass}>
            首页
          </NavLink>
          <NavLink to="/todos" className={navClass}>
            待办清单
          </NavLink>
          <NavLink to="/archive" className={navClass}>
            归档
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/todos" element={<TodoPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
