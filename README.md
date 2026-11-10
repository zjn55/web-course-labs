# web-course-labs

《基于 Web 的网络编程》课程实验仓库（张锦宁 / 2024150114）。

## 目录

- `index.html`：第七周 Todo V2.0（数据驱动 + 事件委托版，单文件）
- `v4-react/`：第十一周 Todo V4.0（React 重构版）
  - `src/components/`：TodoApp、TodoForm、TodoList、TodoItem 四个组件
  - `src/todo.ts`、`src/storage.ts`：业务纯函数与本地存储
  - `src/todo.test.ts`：7 条 vitest 用例
  - `dist/`：构建产物，可直接双击 `dist/index.html` 查看效果
  - 开发：`npm install` → `npm run dev`；构建 `npm run build`；单测 `npm run test`

## 说明

V4.0 把原生 DOM 写法整体改成 React：状态集中在 TodoApp 的 useState，子组件只接收 props、通过回调上抛事件，
增删改一律"复制草稿 → 纯函数改写 → 提交新数组"，全项目不再出现 document.querySelector / getElementById / innerHTML。
