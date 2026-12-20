import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Nguồn duy nhất cho mọi bí mật mà bộ e2e cần (chuỗi kết nối DB, khoá ký JWT).
 *
 * Trước đây mật khẩu SQL nằm rải trong 9 file spec và khoá ký JWT nằm trong
 * jwt-helper.ts - tất cả ĐÃ COMMIT vào git. Đọc lại từ appsettings.json của backend:
 * file đó không được git theo dõi (nằm trong .gitignore vì chứa bí mật), nên bộ test
 * vẫn chạy ngay mà không cần cấu hình thêm, và không nhân bản thêm bí mật vào repo.
 *
 * Đây là file DEV-ONLY, chỉ dùng cho máy local.
 */
export const APP_SETTINGS_PATH = path.resolve(
  __dirname, '..', '..', 'backend_bantayvang', 'BanTayVang.API', 'appsettings.json'
)

let cached: Record<string, any> | undefined

export function readAppSettings(): Record<string, any> {
  if (cached) return cached
  let raw: string
  try {
    // File do Visual Studio ghi thường có BOM, mà JSON.parse không chịu BOM
    raw = readFileSync(APP_SETTINGS_PATH, 'utf8').replace(/^﻿/, '')
  } catch {
    throw new Error(
      `Không đọc được ${APP_SETTINGS_PATH}.\n` +
      `Bộ e2e lấy chuỗi kết nối DB và khoá ký JWT từ file này. Hãy tạo nó từ ` +
      `appsettings.json.example, hoặc đặt các biến môi trường E2E_SQLCMD_CONN và E2E_JWT_SECRET.`
    )
  }
  cached = JSON.parse(raw)
  return cached!
}
