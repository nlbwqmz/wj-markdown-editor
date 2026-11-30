import assert from 'node:assert/strict'

import MarkdownIt from 'markdown-it'
import MarkdownItContainer from 'markdown-it-container'

import markdownItContainerUtil from '../markdownItContainerUtil.js'
import markdownItLineNumber from '../markdownItLineNumber.js'

const { test } = await import('node:test')

test('details 容器必须输出独立 disclosure 结构', () => {
  const md = new MarkdownIt()
  const [detailsContainerPlugin] = markdownItContainerUtil.createContainerPlugin(md, ['details'])
  md.use(MarkdownItContainer, detailsContainerPlugin.type, detailsContainerPlugin)

  const renderedHtml = md.render('::: details 标题\n内容\n:::')

  assert.equal(renderedHtml.includes('wj-markdown-it-container'), false)
  assert.equal(renderedHtml.includes('wj-markdown-it-container-details'), false)
  assert.equal(renderedHtml.includes('style='), false)
  assert.match(renderedHtml, /<details class="wj-preview-details">/u)
  assert.match(renderedHtml, /<summary>/u)
  assert.match(renderedHtml, /wj-preview-details-content/u)
})

test('details 容器必须输出完整的源码行号范围', () => {
  const md = new MarkdownIt()
  markdownItLineNumber(md)
  const [detailsContainerPlugin] = markdownItContainerUtil.createContainerPlugin(md, ['details'])
  md.use(MarkdownItContainer, detailsContainerPlugin.type, detailsContainerPlugin)

  const renderedHtml = md.render('首段\n\n::: details 标题\n内容\n\n:::\n\n第二段')

  assert.match(
    renderedHtml,
    /<details class="wj-preview-details" data-line-start="3" data-line-end="5">/u,
    'details 容器必须携带行号范围，折叠后才能作为可见锚点参与滚动同步',
  )
})
