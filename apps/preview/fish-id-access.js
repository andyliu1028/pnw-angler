import { FishIdentificationError, verifyFishIdInvite } from '../../packages/api-client/index'
import { clearHostedFishIdHistory } from './fish-id-history'

const dialog = document.getElementById('fish-id-entry')
const form = dialog.querySelector('form')
const input = document.getElementById('fish-id-entry-code')
const status = dialog.querySelector('[role=status]')
const cancel = document.getElementById('fish-id-entry-cancel')
const storageKey = 'pnw-angler.fish-id-invite'
let inviteToken
let savedInvite
let pending

export const fishIdInviteToken = () => inviteToken
export const isFishIdInviteChange = event => event.storageArea === localStorage &&
  (event.key === storageKey || event.key === null)

function rememberInvite(token) {
  savedInvite = token
  try {
    if (!token || localStorage.getItem(storageKey) !== token) clearHostedFishIdHistory()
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

export const hasRememberedFishIdInvite = token => Boolean(token) && rememberedInvite() === token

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
  status.textContent = ''
  if (dialog.open) dialog.close()
}

export function restoreFishIdAccess() {
  const saved = rememberedInvite()
  if (!saved) return
  if (/^[a-f0-9]{64}$/.test(saved)) inviteToken = saved
  else forgetFishIdAccess()
}

export function requestFishIdAccess(enter, { revoked = false } = {}) {
  if (pending || dialog.open) return

  async function verify() {
    if (pending) return
    const code = input.value
    if (!code) {
      status.textContent = 'Enter your Fish ID invite code.'
      input.focus()
      return
    }

    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)])
    pending = controller
    input.value = ''
    input.readOnly = true
    status.textContent = 'Checking invite code…'
    try {
      const token = await verifyFishIdInvite(code, signal)
      if (pending !== controller) return
      inviteToken = token
      rememberInvite(token)
      closeInviteDialog()
      enter()
    } catch (error) {
      if (pending !== controller) return
      const codeStatus = error instanceof FishIdentificationError ? error.status : 0
      if (codeStatus === 403) {
        status.textContent = 'That Fish ID invite code was not accepted.'
      } else if (codeStatus === 429) {
        status.textContent = 'Too many invite attempts. Please try again later.'
      } else {
        status.textContent = 'Fish ID is unavailable. Please try again later.'
      }
    } finally {
      if (pending === controller) {
        pending = undefined
        input.readOnly = false
        input.focus()
      }
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    void verify()
  }
  if (revoked) status.textContent = 'Your saved Fish ID invite is no longer valid. Enter the current code.'
  dialog.showModal()
}

cancel.onclick = closeInviteDialog
dialog.addEventListener('cancel', event => {
  event.preventDefault()
  closeInviteDialog()
})
