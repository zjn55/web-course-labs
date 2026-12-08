# web-course-labs

《基于 Web 的网络编程》课程实验仓库（张锦宁 / 2024150114）。

## 目录

- `index.html`：第七周 Todo V2.0（数据驱动 + 事件委托版，单文件）
- `v4-react/`：Todo V4.0（React 重构版，第十一 ~ 十四周迭代至今）
  - `src/pages/`：HomePage、TodoPage、ArchivePage、NotFoundPage 四个页面（第十三周接入 React Router）
  - `src/hooks/useTodos.ts`：todo 状态的增删改封装（第十四周抽出的自定义 Hook）
  - `src/components/`：TodoForm、TodoList、TodoItem、ThemeContext
  - `src/todo.ts`、`src/storage.ts`：业务纯函数与本地存储
  - `src/todo.test.ts`：7 条 vitest 用例
  - `tools/`：渲染观测探针（无头浏览器 CDP），不参与构建，仅用于取证
  - `dist/`：构建产物，可直接双击 `dist/index.html` 查看效果
  - 开发：`npm install` → `npm run dev`；构建 `npm run build`；单测 `npm run test`

## 各周改动

| 周次 | 内容 |
| --- | --- |
| 7 | V2.0 单文件版：数据驱动、事件委托 |
| 11 | V4.0：原生 DOM 改 React，状态集中、纯函数改写 |
| 12 | 主题切换（Context）与 useEffect 持久化 |
| 13 | 接入 React Router，拆成 Home / Todo / 404 三个页面 |
| 14 | 抽 `useTodos` Hook、新增 ArchivePage、memo/useCallback/useMemo 消除冗余重渲染 |

## 说明

V4.0 把原生 DOM 写法整体改成 React：状态集中在 `useTodos` 里，子组件只接收 props、通过回调上抛事件，
增删改一律"复制草稿 → 纯函数改写 → 提交新数组"，全项目不出现 document.querySelector / getElementById / innerHTML。

第十三周起路由与状态分层：`ThemeProvider` 与 `BrowserRouter` 固定在 `main.tsx`，切页面不重建 Context；
`useTodos` 只是逻辑复用，两个页面各自持有一份独立 state（在 /todos 加的任务不会出现在 /archive）。
