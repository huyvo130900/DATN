import { readAppSettings } from './app-settings'

/**
 * Tham số sqlcmd cho các spec phải chạm thẳng vào DB (seed, dọn dẹp, kiểm chứng).
 * Suy ra từ ConnectionStrings:DefaultConnection trong appsettings.json của backend
 * (xem app-settings.ts). Đặt E2E_SQLCMD_CONN để ghi đè.
 */
function buildSqlcmdArgs(): string {
  const override = process.env.E2E_SQLCMD_CONN
  if (override && override.trim()) return override.trim()

  const conn: string | undefined = readAppSettings()?.ConnectionStrings?.DefaultConnection
  if (!conn) throw new Error('appsettings.json không có ConnectionStrings:DefaultConnection.')

  // Chuỗi kết nối ADO.NET: khóa không phân biệt hoa thường, bỏ khoảng trắng quanh dấu =
  const parts = new Map<string, string>()
  for (const seg of conn.split(';')) {
    const i = seg.indexOf('=')
    if (i > 0) parts.set(seg.slice(0, i).trim().toLowerCase(), seg.slice(i + 1).trim())
  }

  const server = parts.get('server') ?? parts.get('data source') ?? 'localhost'
  const database = parts.get('database') ?? parts.get('initial catalog')
  if (!database) throw new Error('Chuỗi kết nối không chỉ ra Database.')

  const trusted = (parts.get('integrated security') ?? parts.get('trusted_connection') ?? '')
    .toLowerCase()
  if (trusted === 'true' || trusted === 'sspi' || trusted === 'yes') {
    return `-S ${server} -E -d ${database}`
  }

  const user = parts.get('user id') ?? parts.get('uid') ?? parts.get('user')
  const password = parts.get('password') ?? parts.get('pwd')
  if (!user || !password) {
    throw new Error('Chuỗi kết nối thiếu User Id/Password và cũng không dùng Integrated Security.')
  }

  return `-S ${server} -U ${user} -P ${password} -d ${database}`
}

export const SQLCMD_CONN = buildSqlcmdArgs()
