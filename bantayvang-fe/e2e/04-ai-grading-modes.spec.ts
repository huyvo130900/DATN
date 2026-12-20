import { test, expect } from '@playwright/test'
import { execSync } from 'child_process'
import { loginWithForm } from './auth-helper'

import { SQLCMD_CONN } from './db-helper'
let submissionId: number

function sql(query: string): string {
  return execSync(`sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; ${query}" -h -1 -W`, {
    encoding: 'utf8',
  })
}

// sqlcmd -h -1 -W ket thuc MOI ket qua SELECT/INSERT bang 1 dong "(N rows affected)" - gia tri
// SCOPE_IDENTITY() nam NGAY TRUOC dong do, khong phai dong cuoi cung. Loc bo dong trailer nay
// truoc khi lay gia tri.
function extractIdentity(sqlOutput: string): number {
  const lines = sqlOutput
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/rows? affected/i.test(l))
  const id = Number(lines.pop())
  if (!Number.isFinite(id)) {
    throw new Error(`extractIdentity: could not parse an id from sqlcmd output: ${JSON.stringify(sqlOutput)}`)
  }
  return id
}

test.describe('Chấm tự luận bằng AI - 2 chế độ', () => {
  test.beforeAll(() => {
    // Seed 1 bai nop + 1 cau tu luan that dang cho cham, dung cau hoi that (co san suggestedAnswer)
    // gan vao de thi that "LONGTIME_DE_1_9A5536" (chi doc du lieu cau hoi that, khong sua).
    // Don rac cua lan chay truoc (neu afterAll khong kip chay vi test fail giua duong) de
    // INSERT duoi day khong vuong unique index / du lieu chong chat.
    sql(
      `DELETE FROM SubmissionDetails WHERE ExamSubmissionId IN ` +
      `(SELECT Id FROM ExamSubmissions WHERE ExamPaperId=21 AND UserId=381 AND ExamPaperCode='LONGTIME_DE_1_9A5536'); ` +
      `DELETE FROM AuditLogs WHERE ExamSubmissionId IN ` +
      `(SELECT Id FROM ExamSubmissions WHERE ExamPaperId=21 AND UserId=381 AND ExamPaperCode='LONGTIME_DE_1_9A5536'); ` +
      `DELETE FROM ExamSubmissions WHERE ExamPaperId=21 AND UserId=381 AND ExamPaperCode='LONGTIME_DE_1_9A5536';`
    )
    const out = sql(
      `INSERT INTO ExamSubmissions (ExamPaperId, UserId, StartTime, Status, TotalQuestions, ExamPaperCode, ExamCampaignId, IsIndividualResultPublished, WarningCount) ` +
      `VALUES (21, 381, DATEADD(HOUR,7,GETUTCDATE()), 'Completed', 1, 'LONGTIME_DE_1_9A5536', 5, 0, 0); SELECT SCOPE_IDENTITY();`
    )
    submissionId = extractIdentity(out)

    execSync(
      `sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; INSERT INTO SubmissionDetails (ExamSubmissionId, QuestionId, EssayAnswer, IsSaved, AnswerTime) VALUES (${submissionId}, 90, N'Xoay tro nguoi benh moi 2 gio de phong loet, giu da kho sach.', 1, GETUTCDATE());" -f 65001`,
      { encoding: 'utf8' }
    )
  })

  test.afterAll(() => {
    if (!submissionId) return
    sql(`DELETE FROM SubmissionDetails WHERE ExamSubmissionId=${submissionId}; DELETE FROM AuditLogs WHERE ExamSubmissionId=${submissionId}; DELETE FROM ExamSubmissions WHERE Id=${submissionId};`)
  })

  test('Chế độ "AI gợi ý, tôi duyệt lại": AI chấm xong KHÔNG tự chốt điểm, chờ người chấm xác nhận', async ({ page }) => {
    await loginWithForm(page, 'admin', 'admin123')
    await page.goto('/admin/grading/bulk')

    // Chon che do "AI goi y, toi duyet lai" - gio la Radix TabsTrigger (role="tab"),
    // khong con la <button> nhu truoc.
    await page.getByRole('tab', { name: 'AI gợi ý, tôi duyệt lại' }).click()
    await page.getByRole('button', { name: /Tải lại/ }).click()

    // Class the doi tu bg-white sang token theme bg-card khi them dark mode
    const card = page.locator('div.bg-card.p-5.rounded-xl', { hasText: 'Xoay tro nguoi benh moi 2 gio' })
    await expect(card).toBeVisible({ timeout: 10_000 })

    await page.getByRole('button', { name: /AI Chấm/ }).click()
    // Cho AI tra ve goi y (co the mat vai giay goi Gemini that)
    await expect(page.getByText(/AI gợi ý:/)).toBeVisible({ timeout: 30_000 })

    // Diem CHUA duoc chot: dau "Chua cham" van con, khong co nut nao dang duoc highlight la diem hien tai
    await expect(page.getByText('Chưa chấm').first()).toBeVisible()
  })

  test('Bấm điểm gợi ý của AI để duyệt thủ công -> điểm được chốt', async ({ page }) => {
    // Nut "AI Cham (n cau)" o test truoc day xep CA HANG DOI chu khong chi the nay, va
    // test do chi cho den khi CO MOT goi y bat ky hien ra. The "Xoay tro nguoi benh..."
    // vi vay co the van dang Pending/Processing khi test nay chay - luc do ba nut diem bi
    // disabled (xem bulk-essay-grading-page.tsx) nen click() treo den het 45s mac dinh.
    // Ngan sach toi da cua backend cho mot cau la MaxRetries 3 x TimeoutSeconds 30, nen
    // phai cho dung the nay san sang thay vi gia dinh no da xong.
    test.setTimeout(150_000)
    await loginWithForm(page, 'admin', 'admin123')
    await page.goto('/admin/grading/bulk')
    await page.getByRole('button', { name: /Tải lại/ }).click()

    // Class the doi tu bg-white sang token theme bg-card khi them dark mode
    const card = page.locator('div.bg-card.p-5.rounded-xl', { hasText: 'Xoay tro nguoi benh moi 2 gio' })
    await expect(card).toBeVisible({ timeout: 10_000 })

    // Bam nut diem 0.5 hoac 1.0 de xac nhan diem AI goi y (tuy AI tra ve gi truoc do)
    const btn = card.getByRole('button', { name: '0.5' })
    await expect(btn).toBeEnabled({ timeout: 120_000 })
    await btn.click()
    await expect(card.getByText(/Chưa chấm/)).toHaveCount(0, { timeout: 5_000 })
  })
})
