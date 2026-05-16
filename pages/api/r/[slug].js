import { supabaseAdmin } from '../../lib/supabase'
import crypto from 'crypto'

// Parse device type from user agent
function getDeviceType(ua) {
  if (!ua) return 'unknown'
  const u = ua.toLowerCase()
  if (u.includes('mobile') || u.includes('android') || u.includes('iphone')) return 'mobile'
  if (u.includes('tablet') || u.includes('ipad')) return 'tablet'
  return 'desktop'
}

// Parse browser name
function getBrowser(ua) {
  if (!ua) return 'unknown'
  const u = ua.toLowerCase()
  if (u.includes('chrome') && !u.includes('edg')) return 'Chrome'
  if (u.includes('firefox')) return 'Firefox'
  if (u.includes('safari') && !u.includes('chrome')) return 'Safari'
  if (u.includes('edg')) return 'Edge'
  if (u.includes('opera') || u.includes('opr')) return 'Opera'
  return 'Other'
}

// Parse OS
function getOS(ua) {
  if (!ua) return 'unknown'
  const u = ua.toLowerCase()
  if (u.includes('windows')) return 'Windows'
  if (u.includes('android')) return 'Android'
  if (u.includes('iphone') || u.includes('ipad')) return 'iOS'
  if (u.includes('mac')) return 'macOS'
  if (u.includes('linux')) return 'Linux'
  return 'Other'
}

// Hash IP for privacy
function hashIP(ip) {
  if (!ip) return null
  return crypto.createHash('sha256').update(ip + 'mpsc-salt').digest('hex').slice(0, 16)
}

export default async function handler(req, res) {
  const { slug } = req.query

  // 1. Look up the link
  const { data: link, error } = await supabaseAdmin
    .from('links')
    .select('id, target_url')
    .eq('slug', slug)
    .single()

  if (error || !link) {
    return res.status(404).send('<h2>Link not found</h2>')
  }

  // 2. Record the click (fire-and-forget — don't block redirect)
  const ua = req.headers['user-agent'] || ''
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress || ''
  const referrer = req.headers['referer'] || null

  // Get country from Vercel's geo headers (automatic on Vercel Edge)
  const country = req.headers['x-vercel-ip-country'] || null
  const city    = req.headers['x-vercel-ip-city'] || null

  supabaseAdmin.from('clicks').insert({
    link_id:    link.id,
    device:     getDeviceType(ua),
    browser:    getBrowser(ua),
    os:         getOS(ua),
    country,
    city,
    referrer,
    ip_hash:    hashIP(ip),
  }).then(() => {}).catch(() => {})

  // 3. Redirect immediately
  res.redirect(302, link.target_url)
}
