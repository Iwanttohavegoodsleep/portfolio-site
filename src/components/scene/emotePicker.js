// Dev only (?emotes): buttons that play each reaction in place, so the user can pick.
export function emotePicker(reactions, play) {
  const box = document.createElement('div')
  box.style.cssText =
    'position:fixed;left:16px;top:96px;z-index:50;display:grid;gap:6px;width:190px;font:15px "Zen Kaku Gothic New",sans-serif'
  const spot = new URLSearchParams(location.search).get('spot') === 'lamppost'
  box.innerHTML = `<a href="?emotes${spot ? '' : '&spot=lamppost'}" style="color:#EFE3C8">See her ${spot ? 'sitting' : 'standing'}</a>`
  reactions.forEach((r, i) => {
    const b = document.createElement('button')
    b.textContent = `${i + 1}. ${r.label}`
    b.dataset.emote = r.name
    b.style.cssText = 'font:inherit;text-align:left;padding:8px 12px;color:#EFE3C8;background:#161220;border:1px solid #C79A3E;cursor:pointer'
    b.onclick = () => play(r)
    if (r.standing && !spot) {
      b.disabled = true
      b.style.opacity = 0.45
      b.textContent += ' (standing only)'
    }
    box.append(b)
  })
  document.body.append(box)
  return () => box.remove()
}
