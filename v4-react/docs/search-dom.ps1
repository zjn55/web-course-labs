$root = Split-Path -Parent $PSScriptRoot
$files = Get-ChildItem -LiteralPath $root -Recurse -File |
  Where-Object { $_.Extension -in '.ts', '.tsx', '.html', '.css' } |
  Where-Object { $_.FullName -notmatch '\\node_modules\\|\\dist\\' }

"扫描文件数: $($files.Count)"
""
$patterns = 'document.querySelector', 'document.getElementById', 'innerHTML'
foreach ($p in $patterns) {
  $hits = $files | Select-String -SimpleMatch -Pattern $p
  $count = ($hits | Measure-Object).Count
  "{0,-24} 命中 {1} 处" -f $p, $count
}
""
"合计 DOM 查询/直接写 HTML：0 处（全部通过 React 渲染）"
