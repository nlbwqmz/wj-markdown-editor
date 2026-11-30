import assert from 'node:assert/strict'

import {
  findClosedDetailsAncestor,
  hasDetailsAncestor,
  isDetailsElement,
  isPreviewElementHiddenByClosedDetails,
  resolvePreviewAnchorElement,
} from '../previewDetailsVisibilityUtil.js'

const { test } = await import('node:test')

function createNode({ tagName = 'div', open, dataset, parentElement = null } = {}) {
  return {
    tagName,
    open,
    dataset,
    parentElement,
  }
}

test('findClosedDetailsAncestor 应只返回关闭状态的 details 祖先', () => {
  const outerDetails = createNode({ tagName: 'details', open: false, dataset: { lineStart: '1', lineEnd: '10' } })
  const paragraph = createNode({ tagName: 'p', parentElement: outerDetails })

  assert.equal(findClosedDetailsAncestor(paragraph), outerDetails)
  assert.equal(isPreviewElementHiddenByClosedDetails(paragraph), true)

  outerDetails.open = true
  assert.equal(findClosedDetailsAncestor(paragraph), null)
  assert.equal(isPreviewElementHiddenByClosedDetails(paragraph), false)
})

test('嵌套 details 时，外层关闭状态优先决定可见性', () => {
  const outerDetails = createNode({ tagName: 'details', open: false })
  const innerDetails = createNode({ tagName: 'details', open: true, parentElement: outerDetails })
  const paragraph = createNode({ tagName: 'p', parentElement: innerDetails })

  assert.equal(findClosedDetailsAncestor(paragraph), outerDetails)
})

test('details 元素自身不应被判定为“被自己的关闭状态隐藏”', () => {
  const detailsElement = createNode({ tagName: 'details', open: false })

  assert.equal(findClosedDetailsAncestor(detailsElement), null)
  assert.equal(isPreviewElementHiddenByClosedDetails(detailsElement), false)
})

test('hasDetailsAncestor 应覆盖自身与祖先两种场景', () => {
  const detailsElement = createNode({ tagName: 'details', open: false })
  const paragraph = createNode({ tagName: 'p', parentElement: detailsElement })
  const plain = createNode({ tagName: 'p' })

  assert.equal(hasDetailsAncestor(detailsElement), true)
  assert.equal(hasDetailsAncestor(paragraph), true)
  assert.equal(hasDetailsAncestor(plain), false)
})

test('resolvePreviewAnchorElement 应把折叠内部节点回退到带行号的 details 容器', () => {
  const detailsElement = createNode({ tagName: 'details', open: false, dataset: { lineStart: '3', lineEnd: '8' } })
  const paragraph = createNode({ tagName: 'p', parentElement: detailsElement })

  assert.equal(resolvePreviewAnchorElement(paragraph), detailsElement)
  assert.equal(resolvePreviewAnchorElement(detailsElement), detailsElement)
})

test('details 容器缺少行号映射时，折叠内部节点不应生成可用锚点', () => {
  const detailsElement = createNode({ tagName: 'details', open: false, dataset: {} })
  const paragraph = createNode({ tagName: 'p', parentElement: detailsElement })

  assert.equal(resolvePreviewAnchorElement(paragraph), null)
})

test('isDetailsElement 应兼容 tagName 与 nodeName 两种节点形态', () => {
  assert.equal(isDetailsElement({ tagName: 'DETAILS' }), true)
  assert.equal(isDetailsElement({ nodeName: 'details' }), true)
  assert.equal(isDetailsElement({ tagName: 'div' }), false)
})
