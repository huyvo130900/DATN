export const ROLES = {
  ADMIN: 'Admin',
  DEPT_MANAGER: 'DeptManager',
  STUDENT: 'Student',
  THI_SINH_NGOAI: 'ThiSinhNgoai',
  TEACHER: 'Teacher',
  SUPERVISOR: 'Supervisor',
} as const

export type RoleType = (typeof ROLES)[keyof typeof ROLES]

export const ROLE_IDS = {
  ADMIN: 1,
  TEACHER: 2,
  STUDENT: 3,
  SUPERVISOR: 4,
  DEPT_MANAGER: 5,
  THI_SINH_NGOAI: 6,
} as const

export const ADMIN_ROLES: RoleType[] = [ROLES.ADMIN]

const CLASSIFICATION = {
  XUAT_SAC: 'Xuất sắc',
  GIOI: 'Giỏi',
  KHA: 'Khá',
  TRUNG_BINH: 'Trung bình',
  KHONG_DAT: 'Không đạt',
} as const

export function getClassification(score: number): string {
  if (score >= 9.0) return CLASSIFICATION.XUAT_SAC
  if (score >= 8.0) return CLASSIFICATION.GIOI
  if (score >= 6.5) return CLASSIFICATION.KHA
  if (score >= 5.0) return CLASSIFICATION.TRUNG_BINH
  return CLASSIFICATION.KHONG_DAT
}

export type ClassificationVariant = 'success' | 'info' | 'outline' | 'warning' | 'danger'

export function getClassificationVariant(score: number): ClassificationVariant {
  if (score >= 9.0) return 'success'
  if (score >= 8.0) return 'info'
  if (score >= 6.5) return 'outline'
  if (score >= 5.0) return 'warning'
  return 'danger'
}

export const MAX_CHEATING_WARNINGS = 6
