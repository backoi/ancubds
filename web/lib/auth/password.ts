import 'server-only'
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCb) as (
  password: string, salt: Buffer, keylen: number
) => Promise<Buffer>

const KEY_LEN = 64

const norm = (s: string) => s.normalize('NFKC')

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(norm(plain), salt, KEY_LEN)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

const MUOI_GIA = Buffer.alloc(16, 7)

export async function verifyPassword(plain: string, stored: string | null): Promise<boolean> {
  if (!stored) {
    await scrypt(norm(plain), MUOI_GIA, KEY_LEN)
    return false
  }
  const [alg, saltHex, keyHex] = stored.split('$')
  if (alg !== 'scrypt' || !saltHex || !keyHex) {
    await scrypt(norm(plain), MUOI_GIA, KEY_LEN)
    return false
  }

  const expected = Buffer.from(keyHex, 'hex')
  if (expected.length !== KEY_LEN) {
    await scrypt(norm(plain), MUOI_GIA, KEY_LEN)
    return false
  }

  const actual = await scrypt(norm(plain), Buffer.from(saltHex, 'hex'), KEY_LEN)
  return timingSafeEqual(expected, actual)
}
