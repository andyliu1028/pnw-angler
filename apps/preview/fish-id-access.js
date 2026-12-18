import { FishIdentificationError, verifyFishIdInvite, verifyFishIdInviteToken } from '../../packages/api-client/index'

const dialog = document.getElementById('fish-id-entry')
const form = dialog.querySelector('form')
const input = document.getElementById('fish-id-entry-code')
const fields = document.getElementById('fish-id-entry-fields')
const title = document.getElementById('fish-id-entry-title')
const status = dialog.querySelector('[role=status]')
const submit = form.querySelector('[type=submit]')
const cancel = document.getElementById('fish-id-entry-cancel')
const storageKey = 'pnw-angler.fish-id-invite'
let inviteToken
let savedInvite
let pending

export const fishIdInviteToken = () => inviteToken

function rememberInvite(token) {
  savedInvite = token
  try {
    if (token) localStorage.setItem(storageKey, token)
    else localStorage.removeItem(storageKey)
  } catch {
    // Access can still be remembered in this tab when storage is unavailable.
  }
}

function rememberedInvite() {
  try {
    return localStorage.getItem(storageKey) || undefined
  } catch {
    return savedInvite
  }
}

export function forgetFishIdAccess() {
  inviteToken = undefined
  rememberInvite(undefined)
}

export function clearFishIdAccess() {
  inviteToken = undefined
  if (pending || dialog.open) closeInviteDialog()
}

function closeInviteDialog() {
  pending?.abort()
  pending = undefined
  input.value = ''
  input.readOnly = false
  submit.disabled = false
  status.textContent = ''
  if (dialog.open) dialog.close()
}

export function requestFishIdAccess(enter, { revoked = false } = {}) {
  if (pending || dialog.open) return
  let saved = rememberedInvite()
  if (saved && !/^[a-f0-9]{64}$/.test(saved)) {
    forgetFishIdAccess()
    saved = undefined
  }

  function renderMode() {
    fields.hidden = Boolean(saved)
    title.textContent = saved ? 'Fish ID access' : 'Enter your Fish ID invite code'
    submit.textContent = saved ? 'Retry' : 'Continue'
  }

  async function verify() {
    if (pending) return
    const code = input.value
    if (!saved && !code) {
      status.textContent = 'Enter your Fish ID invite code.'
      input.focus()
      return
    }

    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)])
    pending = controller
    input.value = ''
    input.readOnly = true
    submit.disabled = true
    status.textContent = saved ? 'Checking saved invite…' : 'Checking invite code…'
    try {
      const token = saved
        ? await verifyFishIdInviteToken(saved, signal).then(() => saved)
        : await verifyFishIdInvite(code, signal)
      if (pending !== controller) return
      inviteToken = token
      rememberInvite(token)
      closeInviteDialog()
      enter()
    } catch (error) {
      if (pending !== controller) return
      const codeStatus = error instanceof FishIdentificationError ? error.status : 0
      if (codeStatus === 403 && saved) {
        forgetFishIdAccess()
        saved = undefined
        renderMode()
        status.textContent = 'Your saved Fish ID invite is no longer valid. Enter the current code.'
      } else if (codeStatus === 403) {
        status.textContent = 'That Fish ID invite code was not accepted.'
      } else if (codeStatus === 429) {
        status.textContent = 'Too many invite attempts. Please try again later.'
      } else {
        status.textContent = 'Fish ID is unavailable. Please try again later.'
      }
      if (!dialog.open) dialog.showModal()
    } finally {
      if (pending === controller) {
        pending = undefined
        input.readOnly = false
        submit.disabled = false
        const retryControl = saved ? submit : input
        retryControl.focus()
      }
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    void verify()
  }
  renderMode()
  if (revoked) status.textContent = 'Your saved Fish ID invite is no longer valid. Enter the current code.'
  if (saved) void verify()
  else dialog.showModal()
}

cancel.onclick = closeInviteDialog
dialog.addEventListener('cancel', event => {
  event.preventDefault()
  closeInviteDialog()
})
