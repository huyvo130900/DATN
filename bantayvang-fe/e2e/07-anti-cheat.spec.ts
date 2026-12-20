import { test, expect } from '@playwright/test'
import { execSync } from 'child_process'
import { mintToken } from './jwt-helper'
import { loginWithToken } from './auth-helper'
import { dismissFullscreenGateIfPresent } from './exam-taking-helper'
import { loadState, type E2EState } from './state'

import { SQLCMD_CONN } from './db-helper'
let submissionId: number

function extractIdentity(sqlOutput: string): number {
  const lines = sqlOutput
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/rows? affected/i.test(l))
  const id = Number(lines.pop())
  if (!Number.isFinite(id)) {
    // Thong diep cu ("khong parse duoc id") che mat nguyen nhan that: thuong la INSERT bi
    // unique index chan vi lan chay truoc de lai du lieu. Noi ro ra de khoi phai dieu tra lai.
    const hint = /duplicate key/i.test(sqlOutput)
      ? ' -- INSERT bi chan boi unique index (du lieu lan chay truoc chua duoc don). '
        + 'Kiem ExamSubmissions con dong InProgress nao cua cung (UserId, ExamPaperId) khong.'
      : ''
    throw new Error(
      `extractIdentity: could not parse an id from sqlcmd output: ${JSON.stringify(sqlOutput)}${hint}`
    )
  }
  return id
}

test.describe('Chống gian lận khi thi', () => {
  let state: E2EState

  test.beforeAll(() => {
    state = loadState()
  })

  test.afterEach(() => {
    if (!submissionId) return
    // CheatWarnings duoc ghi moi lan gui su kien canh bao (blur/tab-switch/...) - phai xoa truoc
    // ExamSubmissions vi co FK rieng, khong nam trong SubmissionDetails/AuditLogs nhu cac spec khac.
    execSync(
      `sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; DELETE FROM CheatWarnings WHERE ExamSubmissionId=${submissionId}; DELETE FROM SubmissionDetails WHERE ExamSubmissionId=${submissionId}; DELETE FROM AuditLogs WHERE ExamSubmissionId=${submissionId}; DELETE FROM ExamSubmissions WHERE Id=${submissionId};" -h -1 -W`,
      { encoding: 'utf8' }
    )
    submissionId = 0
  })

  test('Chuyển tab (blur) -> cảnh báo tăng lên, đồng bộ lại đúng sau F5', async ({ page }) => {
    // Spec 03 (autosave) cung dang nhap bang user 381 va vao thi tren DUNG de thi seed nay qua UI,
    // de lai 1 ExamSubmission 'InProgress'. Unique index UX_ExamSubmissions_User_Exam_InProgress
    // (xem Program.cs) chan INSERT thu hai cho cung (UserId, ExamPaperId) -> test nay fail voi loi
    // "Cannot insert duplicate key row". Don sach bai cua user 381 tren de thi seed truoc khi chen,
    // de spec khong phu thuoc thu tu chay.
    execSync(
      `sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; `
      + `DELETE FROM CheatWarnings WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE UserId=381 AND ExamPaperId=${state.examPaperId}); `
      + `DELETE FROM SubmissionDetails WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE UserId=381 AND ExamPaperId=${state.examPaperId}); `
      + `DELETE FROM AuditLogs WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE UserId=381 AND ExamPaperId=${state.examPaperId}); `
      + `DELETE FROM ExamSubmissions WHERE UserId=381 AND ExamPaperId=${state.examPaperId};" -h -1 -W`,
      { encoding: 'utf8' }
    )

    const out = execSync(
      `sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; INSERT INTO ExamSubmissions (ExamPaperId, UserId, StartTime, Status, TotalQuestions, ExamPaperCode, ExamCampaignId, IsIndividualResultPublished, WarningCount) VALUES (${state.examPaperId}, 381, DATEADD(HOUR,7,GETUTCDATE()), 'InProgress', 1, '${state.examPaperCode}', ${state.campaignId}, 0, 0); SELECT SCOPE_IDENTITY();" -h -1 -W`,
      { encoding: 'utf8' }
    )
    submissionId = extractIdentity(out)

    const token = mintToken({
      userId: 381,
      username: 'bs.nguyenvanan',
      fullName: 'Nguyễn Văn An',
      roleId: 3,
      roleName: 'Student',
      department: 'Khoa Nội',
    })
    await loginWithToken(page, token, `/exam/${submissionId}`)
    await dismissFullscreenGateIfPresent(page)
    await page.locator('input[type="radio"], input[type="checkbox"]').first().waitFor({ state: 'visible', timeout: 10_000 })

    // Gia lap chuyen sang cua so/tab khac
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await expect(page.getByText(/Cảnh báo gian lận lần 1\/6/)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(/1\/6 lần vi phạm/)).toBeVisible()

    // F5 - so canh bao phai duoc dong bo lai tu server, khong ve 0
    await page.reload()
    await dismissFullscreenGateIfPresent(page)
    await expect(page.getByText(/1\/6 lần vi phạm/)).toBeVisible({ timeout: 10_000 })
  })
})
