import apiClient from '@/lib/axios'
import type { DepartmentDto, CreateDepartmentDto, UpdateDepartmentDto, AssignManagerDto, ExamVisibilityDto, DepartmentDashboardDto } from './types'

export const departmentApi = {
  getAll: (params?: { status?: boolean; search?: string; page?: number; pageSize?: number }) =>
    apiClient.get('/Department', { params }),

  getById: (id: number) =>
    apiClient.get<{ success: boolean; data: DepartmentDto }>(`/Department/${id}`),

  getMyDashboard: () =>
    apiClient.get<{ success: boolean; message: string; data: DepartmentDashboardDto }>('/Department/my-dashboard'),

  create: (dto: CreateDepartmentDto) =>
    apiClient.post('/Department', dto),

  update: (id: number, dto: UpdateDepartmentDto) =>
    apiClient.put(`/Department/${id}`, dto),

  delete: (id: number) =>
    apiClient.delete(`/Department/${id}`),

  assignManager: (id: number, dto: AssignManagerDto) =>
    apiClient.post(`/Department/${id}/assign-manager`, dto),

  toggleExamVisibility: (examPaperId: number, dto: ExamVisibilityDto) =>
    apiClient.post(`/Department/exam/${examPaperId}/toggle-visibility`, dto),

  importDepartments: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/Department/import', formData, {
      headers: { 'Content-Type': undefined },
    })
  },

  downloadImportTemplate: () =>
    apiClient.get('/Department/import-template', { responseType: 'blob' }),
}
