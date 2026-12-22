import apiClient from '@/lib/axios'
import type { ApiResponse } from '@/types'
import type {
  ExamPaperDto,
  CreateExamPaperDto,
  ExamAssignmentDto,
  CreateExamAssignmentDto,
  ExtendExamTimeDto,
  ExamPreviewDtoFE,
} from './types'

export const examsApi = {
  getActive: () =>
    apiClient.get<ApiResponse<ExamPaperDto[]>>('/exam/active'),

  getByCode: (examPaperCode: string) =>
    apiClient.get<ApiResponse<ExamPaperDto>>(`/exam/code/${examPaperCode}`),

  create: (data: CreateExamPaperDto) =>
    apiClient.post<ApiResponse<ExamPaperDto>>('/exam', data),
    
  update: (id: number, data: CreateExamPaperDto) =>
    apiClient.put<ApiResponse<ExamPaperDto>>(`/exam/${id}`, { ...data, id }),

  getAssignmentsByExam: (examId: number) =>
    apiClient.get<ApiResponse<ExamAssignmentDto[]>>(`/examassignment/exam/${examId}`),

  getAssignmentsByUser: (userId: number) =>
    apiClient.get<ApiResponse<ExamAssignmentDto[]>>(`/examassignment/user/${userId}`),

  getMyExams: () =>
    apiClient.get<ApiResponse<ExamAssignmentDto[]>>('/examassignment/my-exams'),

  assignUsers: (data: CreateExamAssignmentDto) =>
    apiClient.post<ApiResponse<number>>('/examassignment/assign', data),

  removeAssignment: (assignmentId: number) =>
    apiClient.delete<ApiResponse>(`/examassignment/${assignmentId}`),

  checkAssignment: (examId: number, userId: number) =>
    apiClient.get<ApiResponse<boolean>>(`/examassignment/check/${examId}/${userId}`),

  extendTime: (data: ExtendExamTimeDto) =>
    apiClient.post<ApiResponse>('/examassignment/extend-time', data),
}

export const examsApiExtended = {
  getAll: (status?: string) => {
    const q = status ? `?status=${status}` : ''
    return apiClient.get<ApiResponse<ExamPaperDto[]>>(`/exam${q}`)
  },
  delete: (id: number) =>
    apiClient.delete<ApiResponse>(`/exam/${id}`),
  updateStatus: (id: number, status: string) =>
    apiClient.put<ApiResponse>(`/exam/${id}/status`, { status }),
  preview: (id: number) =>
    apiClient.get<ApiResponse<ExamPreviewDtoFE>>(`/Exam/${id}/preview`),
  getPrintUrl: (id: number) => `/api/Exam/${id}/preview-print`,
}
