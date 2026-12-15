import { Link, useLocation } from 'react-router-dom';

// NotFoundPage：path="*" 的兜底页。把用户实际访问的路径打出来，方便确认兜底确实命中了
export default function NotFoundPage() {
  const location = useLocation();

  return (
    <main className="app">
      <h1>
        404 <small>没有这个页面</small>
      </h1>
      <p className="lead">
        你访问的路径 <code>{location.pathname}</code> 没有匹配到任何路由。
      </p>
      <p className="lead">本站目前只有两个页面：首页 / 和待办清单 /todos。</p>
      <p>
        <Link className="cta" to="/">
          ← 返回首页
        </Link>
      </p>
    </main>
  );
}
