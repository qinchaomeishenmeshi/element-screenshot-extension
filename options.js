/*
 * @Author: qinzhaoxuan
 * @Date: 2025-11-14 15:00:01
 * @LastEditors: qinzhaoxuan
 * @LastEditTime: 2025-11-14 15:00:01
 * @Description: 扩展配置逻辑 - 多选择器管理
 * @FilePath: /element-screenshot-extension/options.js
 */
const listEl = document.getElementById('selectorsList')
const addBtn = document.getElementById('addBtn')
let selectors = []

/**
 * 加载已保存的选择器列表
 * 兼容旧数据（字符串数组）并迁移为对象数组 { name, selector }
 */
async function loadSelectors() {
  const data = await new Promise((resolve) => {
    chrome.storage.local.get(['selectors'], (res) => resolve(res || {}))
  })
  const raw = Array.isArray(data.selectors) ? data.selectors : []
  const normalized = raw.map((item) => {
    if (typeof item === 'string') {
      return { name: '', selector: item }
    }
    const name = typeof item?.name === 'string' ? item.name : ''
    const selector = typeof item?.selector === 'string' ? item.selector : ''
    return { name, selector }
  })
  // 回写迁移结果，确保后续读取为对象结构
  await new Promise((resolve) => chrome.storage.local.set({ selectors: normalized }, () => resolve()))
  return normalized
}

/**
 * 保存选择器列表到本地存储
 * 将当前内存中的 selectors 写入 chrome.storage.local
 */
async function saveSelectors() {
  await new Promise((resolve) => {
    chrome.storage.local.set({ selectors }, () => resolve())
  })
}

/**
 * 渲染列表到页面
 * 每项包含“名称”与“选择器”输入，以及删除按钮，变更即自动保存
 */
function renderList() {
  listEl.innerHTML = ''
  selectors.forEach((item, idx) => {
    const row = document.createElement('div')
    row.className = 'item'

    const nameInput = document.createElement('input')
    nameInput.type = 'text'
    nameInput.value = item.name || ''
    nameInput.placeholder = '名称（例如：产品卡片图片）'
    nameInput.addEventListener('input', async () => {
      selectors[idx].name = nameInput.value.trim()
      await saveSelectors()
    })

    const selectorInput = document.createElement('input')
    selectorInput.type = 'text'
    selectorInput.value = item.selector || ''
    selectorInput.placeholder = '选择器（例如：#main .card img）'
    selectorInput.addEventListener('input', async () => {
      selectors[idx].selector = selectorInput.value.trim()
      await saveSelectors()
    })

    const del = document.createElement('button')
    del.textContent = '删除'
    del.addEventListener('click', async () => {
      selectors.splice(idx, 1)
      await saveSelectors()
      renderList()
    })

    row.appendChild(nameInput)
    row.appendChild(selectorInput)
    row.appendChild(del)
    listEl.appendChild(row)
  })
}

/**
 * 添加一个新的选择器配置项
 * 在数组末尾插入空对象并立即保存与重绘
 */
async function addSelector() {
  selectors.push({ name: '', selector: '' })
  await saveSelectors()
  renderList()
}

/**
 * 初始化配置页面
 * 负责加载数据、首次渲染以及绑定按钮事件
 */
async function initOptionsPage() {
  selectors = await loadSelectors()
  renderList()
  addBtn.addEventListener('click', addSelector)
}

initOptionsPage()