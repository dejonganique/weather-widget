// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Tabs } from './Tabs.tsx'

beforeEach(() => {
  render(
    <Tabs
      label="Voorbeeld"
      tabs={[
        { label: 'Een', content: 'Inhoud een' },
        { label: 'Twee', content: 'Inhoud twee' },
        { label: 'Drie', content: <button>Knop</button>, hasFocusableContent: true },
      ]}
    />,
  )
})

afterEach(cleanup)

function expectSelected(name: string) {
  const tab = screen.getByRole('tab', { selected: true })
  expect(tab.textContent).toBe(name)
  expect(document.activeElement).toBe(tab)
  // Only the panel of the selected tab is visible, and it is named after that tab
  expect(screen.getAllByRole('tabpanel')).toEqual([screen.getByRole('tabpanel', { name })])
}

test('moves with the arrow keys, wraps around, and supports Home and End', async () => {
  const user = userEvent.setup()
  await user.tab()
  expectSelected('Een')

  for (const [key, name] of [
    ['{ArrowRight}', 'Twee'],
    ['{ArrowRight}', 'Drie'],
    ['{ArrowRight}', 'Een'],
    ['{ArrowLeft}', 'Drie'],
    ['{Home}', 'Een'],
    ['{End}', 'Drie'],
  ]) {
    await user.keyboard(key)
    expectSelected(name)
  }
})

test('has one Tab stop for all tabs, followed by the panel', async () => {
  const user = userEvent.setup()
  await user.tab()
  await user.tab()

  expect(document.activeElement).toBe(screen.getByRole('tabpanel', { name: 'Een' }))
})

test('skips the panel when its content can be focused', async () => {
  const user = userEvent.setup()
  await user.click(screen.getByRole('tab', { name: 'Drie' }))
  await user.tab()

  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Knop' }))
})
