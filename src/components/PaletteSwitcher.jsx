export default function PaletteSwitcher({ palettes, activeId, onSelect }) {
  return (
    <>
      <nav className="switcher" aria-label="Colour palette">
        {palettes.map((p) => (
          <button
            key={p.id}
            type="button"
            className={'switcher-btn' + (p.id === activeId ? ' active' : '')}
            aria-pressed={p.id === activeId}
            onClick={() => onSelect(p.id)}
          >
            <span className="swatch" data-palette={p.id} aria-hidden="true" />
            {p.label}
          </button>
        ))}
      </nav>

      {/* Narrow/short screens: six buttons would cover the scene and the
          text box, so the switcher collapses into a select (see styles.css).
          Short labels keep the closed select compact. */}
      <div className="switcher-select-wrap">
        <select
          className="switcher-select"
          aria-label="Colour palette"
          value={activeId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {palettes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.short ?? p.label}
            </option>
          ))}
        </select>
      </div>
    </>
  )
}
