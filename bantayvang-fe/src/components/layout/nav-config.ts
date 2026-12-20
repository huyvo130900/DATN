import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, Users, FileQuestion, CalendarDays,
  Award, BarChart3, ScrollText, Bell, Building2, Trophy, Layers, UserPlus, ClipboardCheck,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
}

/** Trước đây khai báo trùng lặp trong sidebar.tsx (Admin) và dept-manager-layout.tsx (DeptManager). */
export const adminNavItems: NavItem[] = [
  { path: '/admin/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { path: '/admin/users', label: 'Người dùng', icon: Users },
  { path: '/admin/departments', label: 'Khoa/Phòng ban', icon: Building2 },
  { path: '/admin/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion },
  { path: '/admin/question-types', label: 'Loại câu hỏi', icon: Layers },
  { path: '/admin/ky-thi', label: 'Kỳ thi', icon: CalendarDays },
  { path: '/admin/results', label: 'Kết quả thi', icon: Trophy },
  { path: '/admin/grading', label: 'Chấm điểm', icon: Award },
  { path: '/admin/dang-ky-thi', label: 'Duyệt đăng ký', icon: UserPlus },
  { path: '/admin/statistics', label: 'Thống kê', icon: BarChart3 },
  { path: '/admin/audit-log', label: 'Audit Log', icon: ScrollText },
  { path: '/admin/notifications', label: 'Thông báo', icon: Bell },
]

export const deptManagerNavItems: NavItem[] = [
  { path: '/dept-manager/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { path: '/dept-manager/users', label: 'Người dùng', icon: Users },
  { path: '/dept-manager/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion },
  { path: '/dept-manager/ky-thi', label: 'Kỳ thi', icon: CalendarDays },
  { path: '/dept-manager/results', label: 'Kết quả thi', icon: Award },
  { path: '/dept-manager/grading', label: 'Chấm điểm', icon: ClipboardCheck },
  { path: '/dept-manager/dang-ky-thi', label: 'Duyệt đăng ký', icon: UserPlus },
  { path: '/dept-manager/statistics', label: 'Thống kê', icon: BarChart3 },
  { path: '/dept-manager/audit-log', label: 'Audit Log', icon: ScrollText },
  { path: '/dept-manager/notifications', label: 'Thông báo', icon: Bell },
]
