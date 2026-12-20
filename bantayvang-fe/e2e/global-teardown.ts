import fs from 'fs'
import { execSync } from 'child_process'
import { STATE_FILE } from './state'
import { SQLCMD_CONN } from './db-helper'

function sql(query: string) {
  execSync(`sqlcmd ${SQLCMD_CONN} -Q "SET QUOTED_IDENTIFIER ON; ${query}" -h -1 -W`, { encoding: 'utf8' })
}

async function globalTeardown() {
  if (!fs.existsSync(STATE_FILE)) return
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))

  // Xoa thang qua SQL thay vi goi API DELETE: campaign test co StartTime <= now (de spec lam-bai
  // vao thi duoc ngay) nen backend tinh no la "dang dien ra" va tu choi DELETE qua API (dung ly do
  // - day la guard that, khong phai bug) - hop ly khi xoa that nhung can bo qua khi don rac test.
  try {
    if (state.examPaperId) {
      // BUG FIX: truoc day chi xoa ExamPaperQuestions roi xoa ExamPapers - nhung cac spec lam bai
      // (03-autosave, 07-anti-cheat) co tao ExamSubmissions tro vao de thi nay, nen DELETE
      // ExamPapers vuong khoa ngoai, nem loi, bi catch ben duoi va chi in canh bao. Ket qua: de thi
      // E2E_PAPER_* bi bo lai mo coi trong DB sau moi lan chay (da xac nhan tren DB dev), con
      // ExamCampaigns thi xoa duoc nen ExamPapers.ExamCampaignId bi set NULL.
      // Phai don cac bang con cua ExamSubmissions theo dung thu tu khoa ngoai truoc.
      sql(
        `DELETE FROM CheatWarnings WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId=${state.examPaperId}); ` +
        `DELETE FROM SubmissionDetails WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId=${state.examPaperId}); ` +
        `DELETE FROM AuditLogs WHERE ExamSubmissionId IN (SELECT Id FROM ExamSubmissions WHERE ExamPaperId=${state.examPaperId}); ` +
        `DELETE FROM ExamSubmissions WHERE ExamPaperId=${state.examPaperId}; ` +
        `DELETE FROM ExamAssignments WHERE ExamId=${state.examPaperId}; ` +
        `DELETE FROM ExamPaperQuestions WHERE ExamPaperId=${state.examPaperId}; ` +
        `DELETE FROM ExamPapers WHERE Id=${state.examPaperId};`
      )
    }
    if (state.campaignId) {
      sql(
        `DELETE FROM ExamCampaignDepartments WHERE ExamCampaignId=${state.campaignId}; ` +
        `DELETE FROM ExamCampaigns WHERE Id=${state.campaignId};`
      )
    }
  } catch (err) {
    console.warn(`[e2e teardown] cleanup failed - check manually (campaignId=${state.campaignId}, examPaperId=${state.examPaperId}):`, err)
  }

  fs.unlinkSync(STATE_FILE)
}

export default globalTeardown
