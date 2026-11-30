import assert from 'node:assert/strict'

import containerCompletion from '../containerCompletion.js'

const { test } = await import('node:test')

/**
 * 按 CodeMirror 语义构造 mock context：
 * matchBefore 从 pos 向前匹配行内文本，要求匹配结束于 pos，
 * 返回 { from, to, text }，其中 to === pos。
 * state.doc.lineAt 返回光标所在行，用于判定补全是否位于行首。
 */
function createMockContext(docText, pos = docText.length) {
  return {
    pos,
    state: {
      doc: {
        lineAt(target) {
          const lineStart = docText.lastIndexOf('\n', target - 1) + 1
          const nextBreak = docText.indexOf('\n', target)
          const lineEnd = nextBreak === -1 ? docText.length : nextBreak
          return {
            from: lineStart,
            to: lineEnd,
            text: docText.slice(lineStart, lineEnd),
          }
        },
      },
    },
    matchBefore(re) {
      const before = docText.slice(0, pos)
      const anchored = new RegExp(`${re.source}$`, re.flags.replaceAll('g', ''))
      const match = before.match(anchored)
      if (!match) {
        return null
      }
      return { from: match.index, to: pos, text: match[0] }
    },
  }
}

function createMockView() {
  const dispatchList = []
  return {
    dispatchList,
    dispatch(spec) {
      dispatchList.push(spec)
    },
  }
}

function getSuggestions(docText) {
  return containerCompletion(createMockContext(docText))
}

function applyCompletion(docText, predicate) {
  const suggestions = getSuggestions(docText)
  const target = suggestions.find(predicate)
  assert.ok(target, `未在 "${docText}" 的候选中找到目标补全项`)

  const view = createMockView()
  const pos = docText.length
  target.apply(view, target, pos, pos)

  assert.equal(view.dispatchList.length, 1)
  return view.dispatchList[0]
}

test('行首输入 ":" 应返回 6 条容器补全且包含 Details', () => {
  const suggestions = getSuggestions(':')

  assert.equal(suggestions.length, 6)
  assert.ok(suggestions.some(item => item.label === 'Details'))
  assert.ok(suggestions.every(item => item.label !== 'Detail'))
})

test('行首输入 ":detail" 应命中 Details 容器补全', () => {
  const suggestions = getSuggestions(':detail')

  assert.equal(suggestions.length, 1)
  assert.equal(suggestions[0].label, 'Details')
})

test('选择 ":detail" 补全项应插入 "::: Details\\n\\n:::"', () => {
  const spec = applyCompletion(':detail', item => item.label === 'Details')

  assert.equal(spec.changes.from, 0)
  assert.equal(spec.changes.to, 7)
  assert.equal(spec.changes.insert, '::: Details\n\n:::')
  assert.equal(spec.selection.anchor, 12)
})
