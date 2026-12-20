import crypto from 'crypto'
import { readAppSettings } from './app-settings'

// DEV-ONLY: tu ky JWT test bang dung khoa cua may dev local, de khong phai biet mat khau
// that cua tung tai khoan test. Khong dung cho moi truong that.
//
// BUG FIX: khoa ky JWT truoc day duoc hardcode ngay trong file nay, va file nay DA COMMIT
// vao git - ai doc repo cung co the tu ky token Admin cho instance dev. Gio doc tu
// appsettings.json cua backend (file khong duoc git theo doi), hoac tu bien moi truong.
const jwt = readAppSettings()?.JwtSettings ?? {}
const SECRET: string = process.env.E2E_JWT_SECRET || jwt.SecretKey
const ISSUER: string = process.env.E2E_JWT_ISSUER || jwt.Issuer || 'BanTayVang.API'
const AUDIENCE: string = process.env.E2E_JWT_AUDIENCE || jwt.Audience || 'BanTayVang.Client'

if (!SECRET) {
  throw new Error(
    'Khong lay duoc khoa ky JWT: appsettings.json thieu JwtSettings:SecretKey va cung khong co E2E_JWT_SECRET.'
  )
}

function b64url(input: string) {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export interface MintTokenParams {
  userId: number
  username: string
  fullName?: string
  roleId: number
  roleName: string
  department?: string
  managedDeptId?: number
}

export function mintToken({ userId, username, fullName, roleId, roleName, department, managedDeptId }: MintTokenParams): string {
  const header = { alg: 'HS256', typ: 'JWT' }
  const now = Math.floor(Date.now() / 1000)
  const payload = {
    nameid: String(userId),
    unique_name: username,
    email: '',
    given_name: fullName || '',
    role: roleName,
    user_id: String(userId),
    username,
    full_name: fullName || '',
    role_id: String(roleId),
    is_active: 'true',
    remember_me: 'false',
    department_claim: department || '',
    managed_department_id: managedDeptId ? String(managedDeptId) : '',
    jti: crypto.randomUUID(),
    iat: now,
    nbf: now,
    exp: now + 3600 * 6,
    iss: ISSUER,
    aud: AUDIENCE,
  }
  const encHeader = b64url(JSON.stringify(header))
  const encPayload = b64url(JSON.stringify(payload))
  const signingInput = `${encHeader}.${encPayload}`
  const sig = crypto.createHmac('sha256', SECRET).update(signingInput).digest()
  const encSig = Buffer.from(sig).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${signingInput}.${encSig}`
}
