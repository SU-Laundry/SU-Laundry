import { POLICY } from '@/shared/config/policy';
import { db, delay, save } from '@/shared/api/mock/server';
import type { FaultCategory, FaultReport } from '@/shared/types';

export type FaultReportError = 'NOT_FOUND' | 'EMPTY';

export const faultReportApi = {
  /**
   * 고장 신고 — 접수되면 기기를 바로 '점검 중'으로 바꾼다 (관리자가 점검을 마치면 해제).
   * 이미 점검 중이면 새로 만들지 않고 진행 중인 신고를 돌려준다.
   * TODO(백엔드): 사진은 업로드 후 URL 저장, 관리자에게 알림, 점검 중 기기의 예약자에게 안내
   */
  createFaultReport: async (
    machineId: string,
    input: { category: FaultCategory; description: string; photos: string[] },
  ): Promise<FaultReport> => {
    const m = db.machines.find((x) => x.machine_id === machineId);
    if (!m) throw new Error('NOT_FOUND' satisfies FaultReportError);
    const open = db.faultReports.find((r) => r.machine_id === machineId && r.status !== 'RESOLVED');
    if (open && m.current_status === 'MAINTENANCE') return delay(open);

    const report: FaultReport = {
      report_id: `fr-${Date.now()}`,
      machine_id: machineId,
      reporter_user_id: db.ME,
      category: input.category,
      description: input.description.trim().slice(0, POLICY.faultReport.maxDescription),
      photo_urls: input.photos.slice(0, POLICY.faultReport.maxPhotos),
      reported_at: new Date().toISOString(),
      status: 'OPEN',
    };
    db.faultReports.push(report);
    m.current_status = 'MAINTENANCE';
    m.maintenance_since = report.reported_at;
    m.started_at = undefined;
    const name = `${m.machine_number}번 ${m.machine_type === 'DRYER' ? '건조기' : '세탁기'}`;
    db.notifications.unshift({
      id: `n-${report.report_id}`,
      type: 'SYSTEM',
      message: `${name} 고장 신고가 접수됐어요. 점검이 끝날 때까지 '점검 중'으로 표시돼요.`,
      created_at: report.reported_at,
      read: false,
    });
    save();
    return delay(report, 500);
  },
};
