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
const presetList = document.getElementById('presetList')
const openOptionsBtn = document.getElementById('openOptions')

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

/**
 * 加载已配置的选择器列表
 * 兼容旧数据（字符串数组）并转为对象数组 { name, selector }
 */
async function loadConfiguredSelectors() {
  const data = await new Promise((resolve) => {
    chrome.storage.local.get(['selectors'], (res) => resolve(res || {}))
  })
  const raw = Array.isArray(data.selectors) ? data.selectors : []
  const arr = raw
    .map((item) => (typeof item === 'string' ? { name: '', selector: item } : { name: item?.name || '', selector: item?.selector || '' }))
    .filter((x) => x.selector)
  renderPresetButtons(arr)
}

/**
 * 渲染选择器按钮并绑定点击截图行为
 * 每个按钮点击后向后台发送截图请求
 */
function renderPresetButtons(arr) {
  presetList.innerHTML = ''
  if (arr.length === 0) {
    const hint = document.createElement('div')
    hint.textContent = '暂无配置，点击“打开配置页”添加'
    presetList.appendChild(hint)
    return
  }
  arr.forEach(({ name, selector }) => {
    const btn = document.createElement('button')
    btn.textContent = name || selector
    btn.addEventListener('click', () => {
      selectorInput.value = selector
      handleCaptureClick()
    })
    presetList.appendChild(btn)
  })
}

/**
 * 打开扩展配置页面
 * 调用 chrome.runtime.openOptionsPage 在独立标签中显示配置页
 */
function openOptions() {
  chrome.runtime.openOptionsPage()
}

openOptionsBtn.addEventListener('click', openOptions)
loadConfiguredSelectors()
