'use client'
import PaidGate, { useEntitlement } from '@/components/auth/PaidGate'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import MemberShell from '@/components/member/MemberShell'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { storage, getTodayString } from '@/lib/storage'
import { authFetch } from '@/lib/clientAuth'
import { loadDays } from '@/lib/member/store'
import { pullDays, signOutSafely } from '@/lib/member/sync'
import { fetchCloudProfile, saveProfileFields } from '@/lib/supabaseSync'
import { enrichUserProfile } from '@/lib/scrollEngine'
import { FOCUS_MESSAGES } from '@/lib/templates'
import type { User } from '@/lib/types'

const FOCUS_AREAS = Object.keys(FOCUS_MESSAGES) as (keyof typeof FOCUS_MESSAGES)[]

function SettingsPage() {
  const router = useRouter()
  const ent = useEntitlement()
  const [user, setUser] = useState<User | null>(null)
  const [tab, setTab] = useState<'profile' | 'intention' | 'notifications' | 'data'>('profile')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [emailSending, setEmailSending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [form, setForm] = useState({
    firstName: '',
    email: '',
    birthDate: '',
    birthTime: '',
    birthCity: '',
    birthRegion: '',
    birthCountry: '',
    currentFocus: '' as keyof typeof FOCUS_MESSAGES | '',
    currentIntention: '',
    dailyEmail: false,
  })

  useEffect(() => {
    const u = storage.getUser()!
    setUser(u)
    setForm({
      firstName: u.firstName,
      email: u.email,
      birthDate: u.birthDate,
      birthTime: u.birthTime ?? '',
      birthCity: u.birthCity,
      birthRegion: u.birthRegion,
      birthCountry: u.birthCountry,
      currentFocus: u.currentFocus,
      currentIntention: u.currentIntention,
      dailyEmail: u.dailyEmail ?? false,
    })
    // The account decides whether the email is on: it may have been turned
    // off from an unsubscribe link.
    void fetchCloudProfile().then(p => { if (p) setForm(f => ({ ...f, dailyEmail: p.dailyEmail ?? false })) })
  }, [])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    setSaveError('')
    const fields: Partial<User> = {
      firstName: form.firstName,
      email: form.email,
      birthDate: form.birthDate,
      birthTime: form.birthTime || undefined,
      birthCity: form.birthCity,
      birthRegion: form.birthRegion,
      birthCountry: form.birthCountry,
      currentFocus: form.currentFocus as keyof typeof FOCUS_MESSAGES,
      currentIntention: form.currentIntention,
      dailyEmail: form.dailyEmail,
      ...enrichUserProfile({ ...user, birthDate: form.birthDate }),
    }
    const ok = await saveProfileFields(fields)
    setSaving(false)
    setUser({ ...user, ...fields })
    if (!ok) { setSaveError('Your changes did not reach your account. Check your connection and save again.'); return }
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleExport = async () => {
    // Everything written on other devices belongs in the export too.
    if (ent.hasMembership) await pullDays()
    const data = {
      user: storage.getUser(),
      snapshot: storage.getSnapshot(),
      report: storage.getFullReport(),
      days: loadDays(),
      journals: storage.getJournalEntries(),
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scroll-alignment-export-${getTodayString()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClearDevice = async () => {
    if (await signOutSafely()) router.push('/')
  }

  const handleTestEmail = async () => {
    if (!user) return
    setEmailSending(true)
    try {
      const res = await authFetch('/api/send-daily-scroll', {
        method: 'POST',
        body: JSON.stringify({ testMode: true }),
      })
      if (res.ok) {
        setEmailSent(true)
        setTimeout(() => setEmailSent(false), 5000)
      } else {
        alert('Could not send test email. Check that your email preferences are saved.')
      }
    } catch {
      alert('Error sending test email.')
    } finally {
      setEmailSending(false)
    }
  }

  if (!user) return null

  return (
    <MemberShell>
        <div className="max-w-2xl mx-auto px-6 py-12">
          <div className="mb-8">
            <h1 className="m-h2">Settings</h1>
          </div>

          {/* Paid Status Banner */}
          <div className="scroll-card-gold px-6 py-4 mb-8 flex items-center justify-between">
            <div>
              <p className="text-scroll-gold text-sm font-medium">{ent.hasMembership ? 'Scroll Membership' : 'Complete Scroll Alignment reading'}</p>
              <p className="text-scroll-bone-dim/60 text-xs mt-0.5">{ent.hasMembership ? (ent.hasReading ? 'Active, with your complete reading' : 'Active') : 'One-time purchase, yours to keep'}</p>
            </div>
            <span className="text-scroll-gold text-lg">✦</span>
          </div>

          {saveError && <p role="alert" className="mb-6 rounded-lg border border-red-900/40 px-4 py-3 text-sm text-red-300">{saveError}</p>}

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-8">
            {[
              { key: 'profile', label: 'Profile' },
              { key: 'intention', label: 'Intention & Focus' },
              ...(ent.hasMembership ? [{ key: 'notifications', label: 'Notifications' }] : []),
              { key: 'data', label: 'Data' },
            ].map(t => (
              <button key={t.key} onClick={() => setTab(t.key as typeof tab)}
                className={`px-5 py-2 rounded-lg text-sm transition-all ${
                  tab === t.key ? 'bg-scroll-gold text-scroll-black font-semibold' : 'scroll-card text-scroll-bone-dim'
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'profile' && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">First Name</label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    value={form.firstName}
                    onChange={e => update('firstName', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">Email</label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    type="email"
                    value={form.email}
                    onChange={e => update('email', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">Birth Date</label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    type="date"
                    value={form.birthDate}
                    onChange={e => update('birthDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">Birth Time <span className="text-scroll-bone-dim/40">(optional)</span></label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    type="time"
                    value={form.birthTime}
                    onChange={e => update('birthTime', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">Birth City</label>
                <input
                  className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                  value={form.birthCity}
                  onChange={e => update('birthCity', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">State / Region</label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    value={form.birthRegion}
                    onChange={e => update('birthRegion', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-scroll-bone-dim text-xs mb-2 uppercase tracking-wider">Country</label>
                  <input
                    className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
                    value={form.birthCountry}
                    onChange={e => update('birthCountry', e.target.value)}
                  />
                </div>
              </div>

              {/* Read-only numerology info */}
              <Card variant="dark" className="mt-2">
                <p className="text-scroll-bone-dim/50 text-xs uppercase tracking-wider mb-3">Your Codes (recalculated on save)</p>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-scroll-gold font-serif text-xl">{user.lifePathNumber}</p>
                    <p className="text-scroll-bone-dim/50 text-xs mt-1">Life Path</p>
                  </div>
                  <div>
                    <p className="text-scroll-gold font-serif text-lg">{user.chineseZodiac}</p>
                    <p className="text-scroll-bone-dim/50 text-xs mt-1">Zodiac</p>
                  </div>
                  <div>
                    <p className="text-scroll-gold font-serif text-lg">{user.chineseElement}</p>
                    <p className="text-scroll-bone-dim/50 text-xs mt-1">Element</p>
                  </div>
                </div>
              </Card>

              <Button variant="gold" className="w-full" onClick={handleSave} loading={saving}>
                {saved ? '✓ Profile Saved' : 'Save Changes'}
              </Button>
            </div>
          )}

          {tab === 'intention' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <label className="block text-scroll-bone-dim text-sm mb-4">Current Focus Area</label>
                <div className="grid grid-cols-2 gap-2">
                  {FOCUS_AREAS.map(area => (
                    <button key={area} onClick={() => update('currentFocus', area)}
                      className={`px-4 py-3 rounded-lg text-sm text-left transition-all ${
                        form.currentFocus === area
                          ? 'bg-scroll-gold text-scroll-black font-semibold'
                          : 'scroll-card text-scroll-bone-dim hover:border-scroll-gold/20'
                      }`}>
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-scroll-bone-dim text-sm mb-2">Current Intention</label>
                <p className="text-scroll-bone-dim/50 text-xs mb-3">What pattern are you working through right now? What do you want to embody?</p>
                <textarea
                  className="w-full bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm resize-none h-36 outline-none focus:border-scroll-gold"
                  value={form.currentIntention}
                  onChange={e => update('currentIntention', e.target.value)}
                  placeholder="Name it with clarity. Your intention shapes your scroll."
                />
              </div>

              <Button variant="gold" className="w-full" onClick={handleSave} loading={saving}>
                {saved ? '✓ Saved' : 'Update Intention & Focus'}
              </Button>

              <p className="text-scroll-bone-dim/40 text-xs text-center">
                Updating your focus will influence your next Daily Alignment generation.
              </p>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-5 animate-fade-in">
              <Card>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-scroll-bone text-sm font-medium mb-1">Daily Alignment Email</p>
                    <p className="text-scroll-bone-dim/60 text-xs leading-relaxed">
                      Receive your personalized Daily Alignment in your inbox every morning at 7am Eastern. Includes your energy forecast, assignments, power move, and journal prompt.
                    </p>
                  </div>
                  {/* Toggle switch */}
                  <button
                    onClick={() => update('dailyEmail', !form.dailyEmail)}
                    className={`flex-shrink-0 relative w-12 h-6 rounded-full transition-colors ${
                      form.dailyEmail ? 'bg-scroll-gold' : 'bg-scroll-border'
                    }`}
                    aria-label="Toggle daily email"
                  >
                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-scroll-black transition-transform ${
                      form.dailyEmail ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                {form.dailyEmail && (
                  <div className="mt-4 pt-4 border-t border-scroll-border">
                    <p className="text-scroll-bone-dim/50 text-xs mb-3">
                      Sending to: <span className="text-scroll-gold">{form.email || user.email}</span>
                    </p>
                    <Button
                      variant="ghost"
                      onClick={handleTestEmail}
                      disabled={emailSending || emailSent}
                    >
                      {emailSent ? '✓ Test Email Sent' : emailSending ? 'Sending…' : 'Send Test Email Now'}
                    </Button>
                  </div>
                )}
              </Card>

              <Card variant="dark">
                <p className="text-scroll-bone-dim/50 text-xs uppercase tracking-wider mb-2">Delivery Schedule</p>
                <p className="text-scroll-bone text-sm">7:00am Eastern · Every morning</p>
                <p className="text-scroll-bone-dim/40 text-xs mt-1">Your scroll is freshly generated each day based on your active codes.</p>
              </Card>

              <Button variant="gold" className="w-full" onClick={handleSave} loading={saving}>
                {saved ? '✓ Preferences Saved' : 'Save Notification Settings'}
              </Button>

              <p className="text-scroll-bone-dim/40 text-xs text-center">
                You can unsubscribe at any time by toggling this off and saving.
              </p>
            </div>
          )}

          {tab === 'data' && (
            <div className="space-y-5 animate-fade-in">
              <Card>
                <p className="text-scroll-bone text-sm font-medium mb-1">Export Your Data</p>
                <p className="text-scroll-bone-dim/60 text-xs mb-4">Download all your scroll data as a JSON file — your profile, readings, journals, and routines.</p>
                <Button variant="ghost" onClick={handleExport}>Export Data</Button>
              </Card>

              <Card variant="dark">
                <p className="text-scroll-bone text-sm font-medium mb-1">Cloud Sync</p>
                <p className="text-scroll-bone-dim/60 text-xs mb-1">Your Scroll is saved to the cloud. Sign in on any device to restore your data.</p>
                <p className="text-scroll-bone-dim/40 text-xs">Your days and journal are sent as you write them.</p>
              </Card>

              <Card variant="dark" className="border-red-900/30">
                <p className="text-red-400/80 text-sm font-medium mb-1">Clear This Device</p>
                <p className="text-scroll-bone-dim/60 text-xs mb-4">Signs you out and removes your Scroll from this browser. Your account keeps everything. To erase it all, delete your account from Account and billing.</p>
                <button
                  onClick={handleClearDevice}
                  className="px-4 py-2 rounded-lg border border-red-900/40 text-red-400/70 text-sm hover:border-red-400/60 hover:text-red-400 transition-colors">
                  Sign out and clear
                </button>
              </Card>
            </div>
          )}
        </div>
    </MemberShell>
  )
}

export default function SettingsPageGated() {
  return <PaidGate><SettingsPage /></PaidGate>
}
