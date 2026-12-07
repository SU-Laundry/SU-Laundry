// 내 세탁(세션)과 수거 요청
import { POLICY } from '@/shared/config/policy';
import { db, delay, live, myMachineIn, save } from '@/shared/api/mock/server';
import type { PickupRequest } from '@/shared/types';

export type PickupRequestError = 'NO_SESSION' | 'OWN_MACHINE' | 'IN_USE';

const pendingRequestsForMe = (machineId: string) =>
  db.pickupRequests.filter((r) => r.machine_id === machineId && r.target_user_id === db.ME && r.resolution === 'PENDING');

export const laundryApi = {
  getMyMachine: (roomId: string) => {
    const m = myMachineIn(roomId);
    return delay(m && live(m));
  },

  /** 세탁 완료 안내 화면용: 내 세탁기 + 세션(시작·완료·수거 시각) + 받은 수거 요청 */
  getMyLaundry: (roomId: string) => {
    const m = myMachineIn(roomId);
    const session = db.sessions.find((s) => s.session_id === m?.current_session_id);
    const requests = m ? pendingRequestsForMe(m.machine_id) : [];
    return delay({ machine: m && live(m), session, requests });
  },

  /** 내 세탁기에 들어온 처리 전 수거 요청 */
  getPickupRequestsForMe: (machineId: string) => delay(pendingRequestsForMe(machineId)),

  /**
   * "세탁물이 남아 있어요" → 이전 사용자에게 수거 요청 (N03)
   * - 세션의 사용자 = 대상자(target). 벌점 집계를 위해 신고자·대상자·세션을 함께 저장
   * - 같은 세션에 대한 내 요청은 쿨다운 동안 새로 만들지 않고 기존 요청을 돌려준다
   * - 기계 상태는 다시 '사용 완료(수거 대기)'로 되돌린다
   */
  createPickupRequest: async (machineId: string): Promise<PickupRequest> => {
    const m = db.machines.find((x) => x.machine_id === machineId);
    const session = db.sessions.find((s) => s.session_id === m?.current_session_id);
    if (!m || !session) throw new Error('NO_SESSION' satisfies PickupRequestError);
    if (session.user_id === db.ME) throw new Error('OWN_MACHINE' satisfies PickupRequestError);
    if (m.current_status === 'IN_USE') throw new Error('IN_USE' satisfies PickupRequestError);

    const cooldownMs = POLICY.pickupRequestCooldownMinutes * 60_000;
    const recent = db.pickupRequests.find(
      (r) =>
        r.session_id === session.session_id &&
        r.reporter_user_id === db.ME &&
        Date.now() - new Date(r.requested_at).getTime() < cooldownMs,
    );
    if (recent) return delay(recent);

    const req: PickupRequest = {
      request_id: `pr-${Date.now()}`,
      machine_id: m.machine_id,
      session_id: session.session_id,
      reporter_user_id: db.ME,
      target_user_id: session.user_id,
      requested_at: new Date().toISOString(),
      resolution: 'PENDING',
    };
    db.pickupRequests.push(req);
    m.current_status = 'WAITING_PICKUP';
    save();
    // TODO(백엔드): 대상자에게 N03 PUSH 발송
    return delay(req, 400);
  },
};
