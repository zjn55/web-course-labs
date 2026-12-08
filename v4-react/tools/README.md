# tools/（W14 实验取证脚本）

`render-probe.mjs` 用 CDP 驱动一个无头浏览器，真实地打字、点击，把页面 console
输出和截图落到 `../screenshots`。它的作用只是**取证**，不参与构建，也不需要进 `src`。

## 跑法

```powershell
# 1. 起 dev server（另开一个窗口）
npm run dev -- --port 5173 --strictPort

# 2. 起一个带调试端口的无头 Edge（profile 路径不要带空格）
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" `
  --headless=new --remote-debugging-port=9225 --user-data-dir=C:\w14cdp about:blank

# 3. 采集
$env:CDP_PORT="9225"
node tools/render-probe.mjs http://localhost:5173 typing ../screenshots before
node tools/render-probe.mjs http://localhost:5173 task1  ../screenshots task1
```

场景说明：

| 场景 | 做什么 | 产出 |
| --- | --- | --- |
| `typing` | 预置 3 条任务，在输入框打 `abcd`，再点一次勾选 | TodoItem 的渲染行数 + 3 张图 |
| `task1` | TodoPage 加「任务A」，ArchivePage 加「任务B」，再切回、再刷新 | 两页状态是否互通的断言 + 4 张图 |

每个场景都会写一份 `*-result.json`，里面是逐条 console 文本与断言结果，
报告里的渲染次数就是从这份 json 直接数出来的。

## 两个容易踩的点

1. `--user-data-dir` 路径带空格会被拆成多个参数，Edge 直接报
   `Multiple targets are not supported in headless mode`，用 `C:\w14cdp` 这种无空格路径。
2. dev 模式下 `StrictMode` 会把渲染函数调用两遍，所以 dev 的渲染行数是生产构建的两倍；
   对比优化前后要用同一种构建方式，不要拿 dev 的数字去比生产构建的数字。
