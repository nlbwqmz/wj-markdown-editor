/**
 * 解析节点的标签名。
 * 预览锚点工具会在真实 DOM 与测试桩对象之间复用，因此同时兼容 tagName / nodeName。
 */
function resolveNodeName(node) {
  return String(node?.tagName ?? node?.nodeName ?? '').toUpperCase()
}

/**
 * 判断节点是否为 details 元素。
 *
 * @param {any} node
 * @returns {boolean} 返回是否为 details。
 */
export function isDetailsElement(node) {
  return resolveNodeName(node) === 'DETAILS'
}

/**
 * 判断元素是否带有 details 祖先（含自身）。
 * 预览布局索引用它决定是否需要启用折叠可见性过滤。
 *
 * @param {any} element
 * @returns {boolean} 返回是否存在 details 祖先。
 */
export function hasDetailsAncestor(element) {
  let current = element

  while (current) {
    if (isDetailsElement(current)) {
      return true
    }
    current = current.parentElement ?? null
  }

  return false
}

/**
 * 查找元素最近的一层“关闭状态”的 details 祖先。
 * 折叠 details 的后代不会进入渲染树，几何测量会返回全 0；
 * 预览滚动同步与锚点计算必须把它们视为不可见，改用 details 容器本身定位。
 *
 * @param {any} element
 * @returns {any | null} 返回最近的关闭 details 祖先；不存在时返回 null。
 */
export function findClosedDetailsAncestor(element) {
  let current = element?.parentElement ?? null

  while (current) {
    if (isDetailsElement(current) && current.open !== true) {
      return current
    }
    current = current.parentElement ?? null
  }

  return null
}

/**
 * 判断元素是否被关闭的 details 隐藏。
 *
 * @param {any} element
 * @returns {boolean} 返回元素是否不可见。
 */
export function isPreviewElementHiddenByClosedDetails(element) {
  return findClosedDetailsAncestor(element) !== null
}

/**
 * 把锚点元素解析为可参与几何计算的可见节点。
 * - 普通元素原样返回；
 * - 折叠 details 内部元素回退到 details 容器；
 * - details 容器没有行号映射时返回 null，避免用全 0 矩形参与计算。
 *
 * @param {any} element
 * @returns {any | null} 返回可用于锚点计算的元素。
 */
export function resolvePreviewAnchorElement(element) {
  const closedDetails = findClosedDetailsAncestor(element)

  if (!closedDetails) {
    return element
  }

  return closedDetails.dataset?.lineStart !== undefined ? closedDetails : null
}
