import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from './store'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

export function useIsDeptManager() {
  const user = useAppSelector((state) => state.auth.user)
  return user?.role === 'DeptManager' || user?.roleName === 'DeptManager' || user?.roleName === 'Quản lý Khoa'
}
