import { useState, useEffect, useCallback } from 'react'
import Head from 'next/head'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || ''
const PLATFORMS = ['instagram', 'telegram', 'whatsapp', 'youtube', 'other']

const PLATFORM_COLORS = {
  instagram: 'bg-pink-100 text-pink-700',
  telegram:  'bg-blue-100 text-blue-700',
  whatsapp:  'bg-green-100 text-green-700',
  youtube:   'bg-red-100 text-red-700',
  other:     'bg-gray-100 text-gray-600',
}

const PLATFORM_EMOJI = {
  instagram: '📸',
  telegram:  '✈️',
  whatsapp:  '💬',
  youtube:   '▶️',
  other:     '🔗',
}

export default function Dashboard() {
  const [password, setPassword]     = useState('')
  const [authed, setAuthed]         = useState(false)
  const [authError, setAuthError]   = useState('')
  const [links, setLinks]           = useState([])
  const [loading, setLoading]       = useState(false)
  const [creating, setCreating]     = useState(false)
  const [copied, setCopied]         = useState(null)
  const [selectedLink, setSelected] = useState(null)
  const [analytics, setAnalytics]   = useState(null)
  const [form, setForm]             = useState({
    label: '', target_url: '', platform: 'instagram', slug: ''
  })

  const headers = { 'Content-Type': 'application/json', 'x-admin-password': password }

  const fetchLinks = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/links', { headers })
    if (res.ok) {
      const data = await res.json()
      setLinks(data)
    }
    setLoading(false)
  }, [password])

  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthError('')
    const res = await fetch('/api/links', { headers: { 'x-admin-password': password } })
    if (res.ok) {
      setAuthed(true)
      const data = await res.json()
      setLinks(data)
    } else {
      setAuthError('Wrong password. Try again.')
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    const res = await fetch('/api/links', {
      method: 'POST',
      headers,
      body: JSON.stringify(form),
    })
    if (res.ok) {
      setForm({ label: '', target_url: '', platform: 'instagram', slug: '' })
      await fetchLinks()
    }
    setCreating(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this link? All click data will also be removed.')) return
    await fetch(`/api/links?id=${id}`, { method: 'DELETE', headers })
    await fetchLinks()
    if (selectedLink?.id === id) { setSelected(null); setAnalytics(null) }
  }

  const loadAnalytics = async (link) => {
    setSelected(link)
    setAnalytics(null)
    const res = await fetch(`/api/analytics/${link.id}`, { headers })
    if (res.ok) setAnalytics(await res.json())
  }

  const copyLink = (slug) => {
    const url = `${BASE_URL}/api/r/${slug}`
    navigator.clipboard.writeText(url)
    setCopied(slug)
    setTimeout(() => setCopied(null), 2000)
  }

  const totalClicks   = links.reduce((s, l) => s + (l.total_clicks || 0), 0)
  const clicks24h     = links.reduce((s, l) => s + (l.clicks_24h  || 0), 0)
  const clicks7d      = links.reduce((s, l) => s + (l.clicks_7d   || 0), 0)

  if (!authed) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center">
        <Head><title>MPSC Link Tracker — Login</title></Head>
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-8 w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🎯</div>
            <h1 className="text-xl font-semibold text-gray-800">MPSC Link Tracker</h1>
            <p className="text-sm text-gray-500 mt-1">Enter your admin password</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            {authError && <p className="text-red-500 text-xs">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-orange-500 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-orange-600 transition"
            >
              Enter Dashboard
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Head><title>MPSC Link Tracker</title></Head>

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <div>
            <h1 className="text-lg font-semibold text-gray-800">MPSC Link Tracker</h1>
            <p className="text-xs text-gray-400">Track clicks from Instagram, Telegram & more</p>
          </div>
        </div>
        <button onClick={fetchLinks} className="text-xs text-gray-500 hover:text-orange-500 border border-gray-200 rounded-lg px-3 py-1.5">
          ↻ Refresh
        </button>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Total Links', value: links.length, icon: '🔗' },
            { label: 'Total Clicks', value: totalClicks, icon: '👆' },
            { label: 'Last 24 Hours', value: clicks24h, icon: '⚡' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 px-5 py-4">
              <p className="text-xs text-gray-400 mb-1">{s.icon} {s.label}</p>
              <p className="text-2xl font-semibold text-gray-800">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-6">

          {/* Left: Create + List */}
          <div className="col-span-2 space-y-4">

            {/* Create Form */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="text-sm font-medium text-gray-700 mb-4">➕ Create New Tracking Link</h2>
              <form onSubmit={handleCreate} className="space-y-3">
                <input
                  required
                  placeholder="Label  e.g. June Batch — Instagram"
                  value={form.label}
                  onChange={e => setForm({ ...form, label: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
                <input
                  required
                  placeholder="Destination URL  e.g. https://yourapp.com/batch/june"
                  value={form.target_url}
                  onChange={e => setForm({ ...form, target_url: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
                <div className="flex gap-3">
                  <select
                    value={form.platform}
                    onChange={e => setForm({ ...form, platform: e.target.value })}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                  <input
                    placeholder="Custom slug (optional)  e.g. june-ig"
                    value={form.slug}
                    onChange={e => setForm({ ...form, slug: e.target.value })}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full bg-orange-500 text-white rounded-lg py-2 text-sm font-medium hover:bg-orange-600 transition disabled:opacity-50"
                >
                  {creating ? 'Creating…' : 'Create Link'}
                </button>
              </form>
            </div>

            {/* Links List */}
            <div className="space-y-3">
              {loading && <p className="text-sm text-gray-400 text-center py-4">Loading…</p>}
              {links.map(link => (
                <div
                  key={link.id}
                  onClick={() => loadAnalytics(link)}
                  className={`bg-white rounded-xl border p-4 cursor-pointer transition hover:border-orange-300 ${selectedLink?.id === link.id ? 'border-orange-400 ring-1 ring-orange-200' : 'border-gray-100'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PLATFORM_COLORS[link.platform] || PLATFORM_COLORS.other}`}>
                          {PLATFORM_EMOJI[link.platform]} {link.platform}
                        </span>
                        <span className="text-sm font-medium text-gray-800 truncate">{link.label}</span>
                      </div>
                      <p className="text-xs text-gray-400 truncate">{link.target_url}</p>
                      <p className="text-xs text-orange-500 font-mono mt-1 truncate">{BASE_URL}/api/r/{link.slug}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-gray-800">{link.total_clicks}</p>
                      <p className="text-xs text-gray-400">clicks</p>
                      <p className="text-xs text-green-600 mt-0.5">+{link.clicks_24h} today</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={e => { e.stopPropagation(); copyLink(link.slug) }}
                      className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 hover:border-orange-400 hover:text-orange-500 transition"
                    >
                      {copied === link.slug ? '✓ Copied!' : '📋 Copy Link'}
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(link.id) }}
                      className="text-xs border border-red-100 text-red-400 rounded-lg px-3 py-1.5 hover:bg-red-50 transition"
                    >
                      🗑 Delete
                    </button>
                  </div>
                </div>
              ))}
              {!loading && links.length === 0 && (
                <div className="text-center py-10 text-gray-400 text-sm">
                  No links yet. Create your first tracking link above!
                </div>
              )}
            </div>
          </div>

          {/* Right: Analytics Panel */}
          <div className="col-span-1">
            {selectedLink && (
              <div className="bg-white rounded-xl border border-gray-100 p-5 sticky top-6">
                <h2 className="text-sm font-medium text-gray-700 mb-1">📊 {selectedLink.label}</h2>
                <p className="text-xs text-gray-400 mb-4">Last 30 days</p>

                {!analytics && <p className="text-xs text-gray-400">Loading analytics…</p>}
                {analytics && (
                  <div className="space-y-5">
                    <div>
                      <p className="text-3xl font-bold text-gray-800">{analytics.total}</p>
                      <p className="text-xs text-gray-400">total clicks</p>
                    </div>

                    {/* Device breakdown */}
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-2">BY DEVICE</p>
                      {Object.entries(analytics.by_device).sort((a,b)=>b[1]-a[1]).map(([dev, count]) => (
                        <div key={dev} className="flex items-center gap-2 mb-1.5">
                          <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-orange-400 h-2 rounded-full"
                              style={{ width: `${Math.round((count / analytics.total) * 100)}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 w-16 text-right">{dev} ({count})</span>
                        </div>
                      ))}
                    </div>

                    {/* Country breakdown */}
                    {Object.keys(analytics.by_country).length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-2">BY COUNTRY</p>
                        {Object.entries(analytics.by_country).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([country, count]) => (
                          <div key={country} className="flex justify-between text-xs py-1 border-b border-gray-50">
                            <span className="text-gray-600">{country}</span>
                            <span className="font-medium text-gray-700">{count}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Daily clicks */}
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-2">DAILY CLICKS</p>
                      <div className="flex items-end gap-0.5 h-16">
                        {(() => {
                          const entries = Object.entries(analytics.by_date)
                          const max = Math.max(...entries.map(e=>e[1]), 1)
                          return entries.slice(-14).map(([date, count]) => (
                            <div key={date} className="flex-1 group relative">
                              <div
                                className="bg-orange-400 rounded-t w-full"
                                style={{ height: `${Math.round((count / max) * 100)}%`, minHeight: 2 }}
                              />
                              <div className="hidden group-hover:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-1.5 py-0.5 rounded whitespace-nowrap z-10">
                                {date}: {count}
                              </div>
                            </div>
                          ))
                        })()}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Last 14 days</p>
                    </div>
                  </div>
                )}
              </div>
            )}
            {!selectedLink && (
              <div className="bg-white rounded-xl border border-dashed border-gray-200 p-5 text-center text-sm text-gray-400">
                Click any link to see its analytics
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
