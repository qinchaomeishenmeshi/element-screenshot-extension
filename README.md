<!--
 * @Author: qinzhaoxuan 
 * @Date: 2025-11-14 14:00:08
 * @LastEditors: qinzhaoxuan
 * @LastEditTime: 2025-11-14 14:00:53
 * @Description: file content
 * @FilePath: /element-screenshot-extension/README.md
-->
# Element Screenshot Minimal (Manifest V3)

## 功能
在 popup 输入 URL（可选）和 CSS selector，扩展会打开/切换到该页面，滚动到元素，截取当前可视区并裁剪出该元素，自动开始下载 PNG。

## 安装（开发者模式）
1. 打开 chrome://extensions/
2. 打开右上角“开发者模式”
3. 点击 “Load unpacked”，选择本文件夹

## 使用
1. 点击扩展图标打开弹窗。
2. 输入要打开的 URL（或留空表示当前页）。
3. 填写 CSS selector（必填）。
4. 勾选是否在新标签打开（默认勾选）。
5. 点击 “Open & Capture”。
6. 下载会自动开始，文件名：`element_capture.png`

## 注释 & 限制
- 如果元素位于跨域 iframe，扩展无法访问 iframe 内 DOM（浏览器安全限制）。
- 如果页面使用懒加载或动画，可能需要延长 `service_worker.js` 中等待时间（目前是 300ms）。
- OffscreenCanvas 在大多数现代 Chromium 中可用；若不支持，扩展会回退到下载整张可视截图（不是裁剪）。
- 如需高可靠性批量截图或跨域 iframe 支持，请使用 Puppeteer/Playwright（服务端自动化）。
