export function dialog(title, body, label = 'Done') {
  const modal = document.getElementById('pop')
  modal.innerHTML = `<div class="line"><b class="eyebrow">PNW ANGLER</b>
<button aria-label="Close" onclick="this.closest('dialog').close()">×</button></div>
<h2 id="pop-title">${title}</h2>${body}
<button class="primary" onclick="this.closest('dialog').close()">${label}</button>`
  if (!modal.open) modal.showModal()
}
