import { cookies } from 'next/headers'
import { query, queryOne } from './db'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'

export interface User {
  id: string
  username: string
  email: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  role: 'user' | 'admin' | 'moderator'
  is_verified: boolean
  doc_verified: boolean
  address_verified: boolean
  trust_seal: boolean
  positive_ratings: number
  total_sales: number
  total_purchases: number
  balance: number
  created_at: string
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days

  await query(
    'INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
    [userId, token, expiresAt]
  )

  return token
}

export async function getSession(): Promise<User | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('session_token')?.value

  if (!token) return null

  const row = await queryOne<User & { token: string; expires_at: string }>(
    `SELECT u.id, u.username, u.email, u.display_name, u.avatar_url, u.bio,
            u.role, u.is_verified, u.doc_verified, u.address_verified,
            u.trust_seal, u.positive_ratings, u.total_sales,
            u.total_purchases, u.balance, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = $1 AND s.expires_at > NOW()`,
    [token]
  )

  return row || null
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get('session_token')?.value
  if (token) {
    await query('DELETE FROM sessions WHERE token = $1', [token])
  }
}

export async function createUser(data: {
  username: string
  email: string
  password: string
  display_name: string
}): Promise<User> {
  const hash = await hashPassword(data.password)

  const user = await queryOne<User>(
    `INSERT INTO users (username, email, password_hash, display_name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, display_name, avatar_url, bio, role,
               is_verified, doc_verified, address_verified, trust_seal,
               positive_ratings, total_sales, total_purchases, balance, created_at`,
    [data.username, data.email, hash, data.display_name]
  )

  if (!user) throw new Error('Failed to create user')
  return user
}

export async function loginUser(email: string, password: string): Promise<User | null> {
  const row = await queryOne<User & { password_hash: string }>(
    `SELECT id, username, email, display_name, avatar_url, bio, role,
            is_verified, doc_verified, address_verified, trust_seal,
            positive_ratings, total_sales, total_purchases, balance,
            created_at, password_hash
     FROM users WHERE email = $1`,
    [email]
  )

  if (!row) return null
  const valid = await verifyPassword(password, row.password_hash)
  if (!valid) return null

  await query('UPDATE users SET last_login = NOW() WHERE id = $1', [row.id])

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...user } = row
  return user as User
}
