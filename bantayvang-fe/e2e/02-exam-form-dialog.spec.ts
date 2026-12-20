import { test, expect } from '@playwright/test'
import { execSync } from 'child_process'
import { loginWithForm } from './auth-helper'
import { loadState, type E2EState } from './state'
import { openDialog, chooseOption, tickCheckbox } from './ui-helper'

import { SQLCMD_CONN } from './db-helper'
test.describe('Dialog Tạo/Sửa đề thi (vừa khôi phục sau sự cố hỏng file)', () => {
  let state: E2EState

  test.beforeAll(() => {
    state = loadState()
  })

  // Test "Tao de thi moi" tao MOT DE THI THAT qua UI (ma dang DT_<timestamp>_<rand>, do backend
  // sinh nen test khong biet truoc). Truoc day test nay luon fail nen khong ai thay, gio no pass
  // va de lai 1 de thi moi lan chay (da xac nhan tren DB: de id=90 cung 1 bai lam + 1 canh bao
  // dinh kem). Don theo ExamCampaignId cua ky thi test - chi dung toi du lieu do chinh bo test tao.
  test.afterAll(() => {
    if (!state?.campaignId) return
    try {
      execSync(
        `sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; `
        + `DECLARE @ids TABLE(Id int); `
        + `INSERT INTO @ids SELECT Id FROM ExamPapers WHERE ExamCampaignId=${state.campaignId} AND Id<>${state.examPaperId}; `
        + `DELETE FROM CheatWarnings WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId IN (SELECT Id FROM @ids)); `
        + `DELETE FROM SubmissionDetails WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId IN (SELECT Id FROM @ids)); `
        + `DELETE FROM AuditLogs WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId IN (SELECT Id FROM @ids)); `
        + `DELETE FROM ExamSubmissions WHERE ExamPaperId IN (SELECT Id FROM @ids); `
        + `DELETE FROM ExamAssignments WHERE ExamId IN (SELECT Id FROM @ids); `
        + `DELETE FROM ExamPaperQuestions WHERE ExamPaperId IN (SELECT Id FROM @ids); `
        + `DELETE FROM ExamPapers WHERE Id IN (SELECT Id FROM @ids);" -h -1 -W`,
        { encoding: 'utf8' }
      )
    } catch (err) {
      console.warn('[02-exam-form-dialog] khong don duoc de thi vua tao qua UI:', err)
    }
  })

  test.beforeEach(async ({ page }) => {
    await loginWithForm(page, 'admin', 'admin123')
    await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 10_000 })
    await page.goto('/admin/exams')
  })

  test('Tạo đề thi mới: chọn kỳ thi, chọn câu hỏi từ ngân hàng, submit thành công', async ({ page }) => {
    await page.getByRole('button', { name: 'Tạo đề thi' }).click()
    // Dialog nay la Radix Dialog render trong portal - phai tim theo role="dialog",
    // KHONG dung class (xem giai thich trong ui-helper.ts).
    const dialog = openDialog(page)
    await expect(dialog.getByText('Tạo đề thi mới')).toBeVisible()

    // Chon ky thi test da seed san (khong dung campaign that trong DB, tranh dung vao du lieu san xuat).
    // Nhan hien thi cua option la campaignName, ma global-setup dat ten co chua ca campaignCode.
    await chooseOption(page, dialog.getByRole('combobox').first(), new RegExp(state.campaignCode))

    // Doi danh sach cau hoi trong ngan hang tai xong, tick cau dau tien
    await expect(dialog.getByText('Đang tải...')).toHaveCount(0, { timeout: 10_000 })
    await tickCheckbox(dialog)
    await expect(dialog.getByText(/Đã chọn:\s*1\s*câu/)).toBeVisible()

    await dialog.getByRole('button', { name: 'Tạo đề thi', exact: true }).click()
    await expect(page.getByText(/Tạo đề thi thành công/)).toBeVisible({ timeout: 10_000 })
  })

  test('Sửa đề thi test đã seed: dialog mở đúng chế độ Cập nhật, giữ nguyên câu hỏi đã chọn', async ({ page }) => {
    const row = page.locator('tr', { hasText: state.examPaperCode })
    await expect(row).toBeVisible({ timeout: 10_000 })
    await row.locator('button[title="Chỉnh sửa"]').click()

    await expect(page.getByRole('heading', { name: 'Cập nhật đề thi' })).toBeVisible()
    // Fix vua khoi phuc: che do sua phai tu dong tick san (các) cau hoi da co trong de thi,
    // KHONG duoc de trong "Da chon: 0 cau".
    await expect(page.getByText(/Đã chọn:\s*1\s*câu/)).toBeVisible({ timeout: 10_000 })

    await page.getByRole('button', { name: 'Hủy' }).click()
    await expect(page.getByText('Cập nhật đề thi')).toHaveCount(0)
  })
})
