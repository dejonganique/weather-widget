import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from 'react'

export type Tab = {
  label: string
  content: ReactNode
  /** Set this when the content starts with a focusable element; the panel is then no extra Tab stop */
  hasFocusableContent?: boolean
}

type TabsProps = {
  /** Accessible name of the list of tabs */
  label: string
  tabs: Tab[]
}

/** WAI-ARIA tabs pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ */
export function Tabs({ label, tabs }: TabsProps) {
  const [selected, setSelected] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()

  function handleKeyDown(event: KeyboardEvent) {
    const targets: Record<string, number> = {
      ArrowRight: (selected + 1) % tabs.length,
      ArrowLeft: (selected - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }
    if (!(event.key in targets)) return

    event.preventDefault() // Home and End would scroll the page
    const target = targets[event.key]
    setSelected(target)
    tabRefs.current[target]?.focus()
  }

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tabs__list">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={index === selected}
            // Roving tabindex: Tab only stops at the selected tab, arrow keys move between tabs
            tabIndex={index === selected ? 0 : -1}
            className="tabs__tab"
            onClick={() => setSelected(index)}
            onKeyDown={handleKeyDown}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab, index) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selected}
          tabIndex={tab.hasFocusableContent ? undefined : 0}
          className="tabs__panel"
        >
          {index === selected && tab.content}
        </div>
      ))}
    </div>
  )
}
