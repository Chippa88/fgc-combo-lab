import { useState } from 'react'
import {
  isSupabaseConfigured,
  signInWithMagicLink,
  signInWithProvider,
  signOutCloud,
  type AuthSnapshot,
} from '../storage/cloud'
import { saveProfile, type PlayerProfile } from '../storage/leaderboard'

interface Props {
  open: boolean
  stealth: boolean
  auth: AuthSnapshot
  profile: PlayerProfile
  onClose: () => void
  onProfile: (profile: PlayerProfile) => void
  onOpenPublicProfile?: () => void
}

export function AccountModal({ open, stealth, auth, profile, onClose, onProfile, onOpenPublicProfile }: Props) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  if (!open) return null

  const update = (next: PlayerProfile) => {
    onProfile(next)
    saveProfile(next)
  }

  return (
    <div className="modal-backdrop" data-testid="account-modal">
      <div className="modal-card">
        <header>
          <strong>{stealth ? 'Profile' : 'Account'}</strong>
          <button type="button" data-testid="account-close" onClick={onClose}>
            Close
          </button>
        </header>
        <label>
          {stealth ? 'Tag' : 'Player tag'}
          <input
            data-testid="account-tag"
            value={profile.tag}
            onChange={(e) => update({ ...profile, tag: e.target.value.slice(0, 16) })}
          />
        </label>
        <label>
          {stealth ? 'Device' : 'Controller badge'}
          <select
            data-testid="account-controller"
            value={profile.controller}
            onChange={(e) => update({ ...profile, controller: e.target.value })}
          >
            <option value="Hitbox">{stealth ? 'Device A' : 'Hitbox'}</option>
            <option value="Fightstick">{stealth ? 'Device C' : 'Fightstick'}</option>
            <option value="Gamepad">{stealth ? 'Device D' : 'Gamepad'}</option>
            <option value="Keyboard">{stealth ? 'Device E' : 'Keyboard'}</option>
            <option value="Leverless">{stealth ? 'Device B' : 'Leverless'}</option>
            <option value="Pad">{stealth ? 'Device D' : 'Pad'}</option>
          </select>
        </label>
        {!auth.configured && (
          <div className="setup-note" data-testid="account-local-mode">
            <p>
              {stealth
                ? 'Local profile only. Cloud sign-in is not configured.'
                : 'Guest / local mode. Progress stays in this browser. Add Supabase keys to enable Google, GitHub, Discord, magic link, cloud sync, and global leaderboards.'}
            </p>
            {!stealth && (
              <ol>
                <li>Create a Supabase project and enable Google, GitHub, and Discord providers.</li>
                <li>Run <code>supabase/migrations/001_accounts_movedex_leaderboards.sql</code>.</li>
                <li>
                  Copy <code>.env.example</code> to <code>.env.local</code> and set{' '}
                  <code>VITE_SUPABASE_URL</code> plus <code>VITE_SUPABASE_ANON_KEY</code>.
                </li>
              </ol>
            )}
          </div>
        )}
        {auth.configured && !auth.user && (
          <div className="auth-actions" data-testid="account-oauth">
            <button type="button" data-testid="login-google" onClick={() => void signInWithProvider('google')}>
              Google
            </button>
            <button type="button" data-testid="login-github" onClick={() => void signInWithProvider('github')}>
              GitHub
            </button>
            <button type="button" data-testid="login-discord" onClick={() => void signInWithProvider('discord')}>
              Discord
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void signInWithMagicLink(email)
                  .then(() => setMessage('Check your email for the magic link.'))
                  .catch((err: Error) => setMessage(err.message))
              }}
            >
              <input
                data-testid="login-email"
                type="email"
                placeholder="Email for magic link"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" data-testid="login-magic">
                Send magic link
              </button>
            </form>
            {message && <p className="hint">{message}</p>}
          </div>
        )}
        {auth.user && (
          <div data-testid="account-signed-in">
            <p>{auth.user.email ?? auth.user.id}</p>
            <button type="button" data-testid="account-signout" onClick={() => void signOutCloud()}>
              Sign out
            </button>
          </div>
        )}
        {onOpenPublicProfile && (
          <button type="button" data-testid="account-open-profile" onClick={onOpenPublicProfile}>
            {stealth ? 'Open card' : 'View public profile'}
          </button>
        )}
        <p className="hint">
          {isSupabaseConfigured()
            ? stealth
              ? 'Cloud sync merges local catalog progress after sign-in.'
              : 'Cloud sync merges local Move-Dex progress after sign-in.'
            : 'Local-first mode is active.'}
        </p>
      </div>
    </div>
  )
}
