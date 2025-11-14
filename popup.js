/*
 * @Author: qinzhaoxuan
 * @Date: 2025-11-14 14:00:04
 * @LastEditors: qinzhaoxuan
 * @LastEditTime: 2025-11-14 14:00:33
 * @Description: file content
 * @FilePath: /element-screenshot-extension/popup.js
 */
const selectorInput = document.getElementById('selector')
const goBtn = document.getElementById('go')
const status = document.getElementById('status')

/**
 * 在当前活动标签页执行元素截图
 * 读取 CSS 选择器后发送 capture_current_tab 消息给后台，无需打开新标签
 */
function handleCaptureClick() {
  const selector = selectorInput.value.trim()
  if (!selector) {
    status.textContent = '请输入 CSS 选择器'
    return
  }

  status.textContent = '请求发送中...'

  chrome.runtime.sendMessage({ action: 'capture_current_tab', selector }, (resp) => {
    if (chrome.runtime.lastError) {
      status.textContent = '错误: ' + chrome.runtime.lastError.message
      return
    }
    status.textContent = resp?.message || '已发送请求'
  })
}

goBtn.addEventListener('click', handleCaptureClick)
