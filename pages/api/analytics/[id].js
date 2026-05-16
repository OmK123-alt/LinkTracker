import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  const auth = req.headers['x-admin-password']
  if (auth !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const { id } = req.query

  if (req.method === 'GET') {
    // Clicks over last 30 days grouped by day
    const { data: daily, error: e1 } = await supabaseAdmin
      .from('clicks')
      .select('clicked_at, device, browser, os, country')
      .eq('link_id', id)
      .gte('clicked_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('clicked_at', { ascending: true })

    if (e1) return res.status(500).json({ error: e1.message })

    // Group by date
    const byDate = {}
    const byDevice = {}
    const byCountry = {}

    daily.forEach(c => {
      const date = c.clicked_at.slice(0, 10)
      byDate[date] = (byDate[date] || 0) + 1

      const dev = c.device || 'unknown'
      byDevice[dev] = (byDevice[dev] || 0) + 1

      const country = c.country || 'Unknown'
      byCountry[country] = (byCountry[country] || 0) + 1
    })

    return res.status(200).json({
      total: daily.length,
      by_date: byDate,
      by_device: byDevice,
      by_country: byCountry,
    })
  }

  res.status(405).end()
}
