import { User } from '../models/index.js'

// Finds the user for a signed-in Clerk account, creating the record on the first request.
// Safe when two first requests arrive together: the unique clerkUserId lets only one create win.
export async function ensureUser(auth) {
  let user = await User.findOne({ clerkUserId: auth.clerkUserId })

  if (!user) {
    try {
      return await User.create({
        clerkUserId: auth.clerkUserId,
        email: auth.email,
        name: auth.name,
      })
    } catch (err) {
      if (err?.code !== 11000) throw err
      user = await User.findOne({ clerkUserId: auth.clerkUserId })
    }
  }

  // Clerk owns the email address, so keep our copy in step. A name the guest has set stays theirs.
  let changed = false
  if (auth.email && user.email !== auth.email.toLowerCase()) {
    user.email = auth.email
    changed = true
  }
  if (auth.name && !user.name) {
    user.name = auth.name
    changed = true
  }
  if (changed) await user.save()
  return user
}

export async function updateProfile(user, fields) {
  user.set(fields)
  await user.save()
  return user
}

export function toMe(user, role) {
  return {
    id: String(user.id ?? user._id),
    email: user.email ?? null,
    name: user.name ?? null,
    phone: user.phone ?? null,
    role,
  }
}
