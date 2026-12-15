# todo-ts-v5 —— Todo V5.0（第十五周：对接 Mock API + 部署上线）

在 V4.0 基础上做的一件事：**让应用真正发请求、真正上线**，不重写 Todo 业务。

## 这一版多了什么

| 层次 | 文件 | 职责 |
| --- | --- | --- |
| API 层 | `src/api/client.ts` | 统一请求入口：`!res.ok` 抛 HttpError、204 直接返回、JSON 解析失败抛 DataError、AbortError 判定 |
| API 层 | `src/api/todos.ts`、`src/api/stats.ts` | 每个接口一个函数，返回校验过的数据（`Array.isArray` + 逐项字段校验） |
| Hook 层 | `src/hooks/useTodos.ts` | 三态 + AbortController 取消 + reloadKey 重试 + 防重复提交 + CRUD |
| Hook 层 | `src/hooks/useStats.ts` | 统计区域自己的三态，与任务列表互不影响 |
| Hook 层 | `src/hooks/useLocalTodos.ts` | W14 的内存版逻辑，留给纯内存的 ArchivePage |
| Mock | `mock/server.mjs` | 开发用的真 HTTP Mock API（8787），由 Vite proxy 转发 `/api` |
| Mock | `src/mock/*` | 生产构建里的后端：MSW 在 Service Worker 层拦 `/api/*` |

## 接口契约

| 方法 | 路径 | 成功 | 失败 |
| --- | --- | --- | --- |
| GET | `/api/todos` | 200 `Todo[]` | 500（可注入） |
| POST | `/api/todos` | 201 `Todo` | 200 `{ok:false,error}`（同名任务，业务失败） |
| PUT | `/api/todos/:id` | 200 `Todo` | 404 |
| DELETE | `/api/todos/:id` | 204 无 body | 404 |
| GET | `/api/stats` | 200 `{total,active,completed}` | 500（可注入） |

## 跑起来

```bash
npm install
npm run mock      # 终端 1：Mock API，http://127.0.0.1:8787
npm run dev       # 终端 2：http://localhost:5175（/api 走 proxy）
npm run build     # tsc --noEmit && vite build
npm run preview   # 生产包预览：http://localhost:4175（MSW 接管 /api）
```

取证脚本（需要本机 Chrome）：

```bash
node tools/capture-w15.mjs            # 三态 / 500 / 断网 / CRUD / 连点 / 深链截图 → tools/evidence/
node tools/probe-prod.mjs <url>        # 生产包或线上地址自检（SW 是否接管、能否新增）
```

## 部署

- 线上地址：<https://zjn55.github.io/web-course-labs/>
- 构建：`VITE_BASE=/web-course-labs/ npm run build`（子路径部署，路由 basename 跟着 `BASE_URL` 走）
- 发布：把 `dist/` 推到 `gh-pages` 分支，并把 `index.html` 复制一份成 `404.html`（GitHub Pages 的 SPA 回退）
- 为什么生产要 MSW：**Vite proxy 只活在 dev server 里**，`build` 之后没有 Node 进程；静态托管没有后端，
  所以用 Service Worker 在网络层模拟 `/api/*`。换成真后端时，只改 `VITE_API_URL` 并去掉 MSW 启动即可。

## 环境变量

| 变量 | 作用 | 开发 | 生产 |
| --- | --- | --- | --- |
| `VITE_API_URL` | API 基址 | 不配，默认 `/api`，走 proxy | 配真实后端或同源 `/api`（Nginx 反代） |
| `VITE_BASE` | 构建输出前缀 | `/` | `/web-course-labs/` |

`VITE_` 变量在构建时被注入客户端代码，产物人人可见，**不能放密钥**。
