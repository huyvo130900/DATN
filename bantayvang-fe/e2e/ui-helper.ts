import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Helper cho bộ UI mới (Radix) sau đợt đại tu giao diện.
 *
 * Trước đây các spec tự tìm hộp thoại bằng `page.locator('div.fixed.inset-0.z-50')`.
 * Radix Dialog render HAI phần tử anh em trong portal:
 *   - DialogOverlay  -> div.fixed.inset-0.z-50 (lớp nền đen, RỖNG)
 *   - DialogContent  -> div.fixed.left-1/2... kèm role="dialog" (chứa nội dung)
 * Selector cũ khớp đúng lớp overlay rỗng, nên Playwright "tìm thấy" phần tử nhưng
 * mọi `getByText` bên trong đều không thấy gì. Dùng vai trò ARIA thay vì class để
 * không vỡ lại lần sau khi đổi Tailwind class.
 */
export function openDialog(page: Page): Locator {
  // .last(): khi một confirm-dialog mở đè lên dialog đang có, cái sau cùng là cái trên cùng
  return page.getByRole('dialog').last()
}

/**
 * Chọn một mục trong Radix Select.
 *
 * Radix Select KHÔNG render <select>/<option> native nữa: trigger là
 * <button role="combobox">, còn các mục render trong portal ở document.body với
 * role="option" - nên phải tìm option bằng `page`, không phải bằng locator của dialog.
 * Cũng không còn attribute `value` để đọc; chọn trực tiếp theo nhãn hiển thị.
 */
export async function chooseOption(
  page: Page,
  trigger: Locator,
  optionName: string | RegExp,
  { attempts = 6, waitPerAttempt = 2_000 }: { attempts?: number; waitPerAttempt?: number } = {}
): Promise<void> {
  const option = page.getByRole('option', { name: optionName })

  // Danh sach trong cac dropdown nay duoc nap BAT DONG BO sau khi trang/dialog mount
  // (vd exams-page goi examCampaignApi.getAll() trong useEffect). Native <select> + Playwright
  // `selectOption()` tu dong cho option xuat hien, nhung Radix thi khong: click vao trigger chi
  // mo listbox voi dung nhung gi dang render o thoi diem do - neu du lieu chua ve thi chi co
  // dong placeholder. Da xac nhan truc tiep: cung mot trang, lan cham thi thay 10 option, lan
  // nhanh chi thay 1. Nen phai mo - kiem - dong - thu lai cho tung den khi option xuat hien.
  for (let i = 0; i < attempts; i++) {
    await trigger.click()
    try {
      await option.first().waitFor({ state: 'visible', timeout: waitPerAttempt })
      await option.first().click()
      // Radix dong listbox bang animation - cho no bien mat de click ke tiep khong bi chan
      await expect(page.getByRole('listbox')).toHaveCount(0, { timeout: 10_000 })
      return
    } catch {
      // Dong listbox roi thu lai - du lieu co the vua ve xong giua hai lan thu
      await page.keyboard.press('Escape')
      await expect(page.getByRole('listbox')).toHaveCount(0, { timeout: 5_000 })
    }
  }
  throw new Error(
    `chooseOption: khong tim thay option ${optionName} sau ${attempts} lan mo dropdown ` +
    `(${(attempts * waitPerAttempt) / 1000}s). Kiem xem danh sach co thuc su duoc nap chua.`
  )
}

/**
 * Xác nhận hộp thoại confirm trong ứng dụng.
 *
 * Đợt đại tu đã thay `window.confirm()` bằng ConfirmProvider (components/ui/confirm-dialog.tsx),
 * nên `page.once('dialog', d => d.accept())` KHÔNG còn bắt được gì và test sẽ treo.
 * Nhãn nút lấy từ `confirmText` ở nơi gọi (vd 'Xóa', 'Xóa vĩnh viễn', 'Vô hiệu hóa').
 */
export async function acceptConfirm(page: Page, confirmText: string | RegExp): Promise<void> {
  const confirmDialog = page.getByRole('dialog').last()
  await confirmDialog.waitFor({ state: 'visible', timeout: 10_000 })
  await confirmDialog.getByRole('button', { name: confirmText }).click()
  await expect(confirmDialog).toHaveCount(0, { timeout: 10_000 })
}

/**
 * Tick một Radix Checkbox.
 * CheckboxPrimitive.Root render <button role="checkbox">, không phải input[type=checkbox],
 * nên `.check()` và `input[type="checkbox"]` đều không dùng được nữa.
 */
export async function tickCheckbox(scope: Locator, index = 0): Promise<void> {
  const box = scope.getByRole('checkbox').nth(index)
  await box.waitFor({ state: 'visible', timeout: 10_000 })
  if ((await box.getAttribute('data-state')) !== 'checked') {
    await box.click()
  }
  await expect(box).toHaveAttribute('data-state', 'checked', { timeout: 5_000 })
}
