import { createClient } from '@supabase/supabase-js'

async function seedAdmin() {
  const url = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  const fullName = process.env.ADMIN_NAME || 'Admin'

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment')
  }
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running npm run seed:admin')
  }

  const db = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  const { data: existingList, error: listErr } = await db.auth.admin.listUsers()
  if (listErr) throw listErr

  let userId = existingList.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id

  if (!userId) {
    const { data: created, error: createErr } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: 'admin' },
      user_metadata: { full_name: fullName }
    })
    if (createErr || !created.user) throw createErr || new Error('Failed to create admin user')
    userId = created.user.id
    console.log(`Created admin auth user: ${email}`)
  } else {
    const { error: updateErr } = await db.auth.admin.updateUserById(userId, {
      password,
      app_metadata: { role: 'admin' }
    })
    if (updateErr) throw updateErr
    console.log(`Updated existing admin auth user: ${email}`)
  }

  const { error: profErr } = await db.from('profiles').upsert({
    id: userId,
    email: email.toLowerCase(),
    full_name: fullName,
    role: 'admin',
    is_active: true
  })

  if (profErr) throw profErr
  console.log(`Admin profile ready for ${email} (${userId})`)
}

seedAdmin().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
