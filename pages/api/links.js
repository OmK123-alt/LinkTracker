import { supabaseAdmin } from '../../lib/supabase'

export default async function handler(req, res) {
  // Simple password check
  const auth = req.headers['x-admin-password']
  if (auth !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method === 'POST') {
    const { label, target_url, platform, slug } = req.body

    if (!label || !target_url) {
      return res.status(400).json({ error: 'label and target_url are required' })
    }

    // Generate slug: use custom or auto-generate from label
    const finalSlug = slug
      ? slug.toLowerCase().replace(/[^a-z0-9-]/g, '-')
      : label.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20) + '-' + Date.now().toString(36)

    const { data, error } = await supabaseAdmin
      .from('links')
      .insert({ label, target_url, platform: platform || 'other', slug: finalSlug })
      .select()
      .single()

    if (error) return res.status(500).json({ error: error.message })
    return res.status(201).json(data)
  }

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('link_stats')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json(data)
  }

  if (req.method === 'DELETE') {
    const { id } = req.query
    const { error } = await supabaseAdmin.from('links').delete().eq('id', id)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ success: true })
  }

  res.status(405).end()
}
