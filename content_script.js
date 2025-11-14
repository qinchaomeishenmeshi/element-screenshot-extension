/*
 * @Author: qinzhaoxuan
 * @Date: 2025-11-14 13:59:56
 * @LastEditors: qinzhaoxuan
 * @LastEditTime: 2025-11-14 14:00:39
 * @Description: file content
 * @FilePath: /element-screenshot-extension/content_script.js
 */
// content_script.js
;(function () {
  // listener for messages from service worker
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.action === 'getElementRect') {
      const selector = msg.selector
      let el = null
      try {
        el = document.querySelector(selector)
      } catch (e) {
        sendResponse({ ok: false, error: 'selector parse error: ' + e.message })
        return
      }
      if (!el) {
        sendResponse({ ok: false, error: '找不到元素: ' + selector })
        return
      }

      // scroll element into view center to make sure it's visible
      try {
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' })
      } catch (e) {}

      // wait a frame for layout to stabilize
      requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect()
        sendResponse({
          ok: true,
          rect: {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            devicePixelRatio: window.devicePixelRatio || 1,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            scrollX: window.scrollX,
            scrollY: window.scrollY
          }
        })
      })

      // indicate async
      return true
    }
  })
})()
