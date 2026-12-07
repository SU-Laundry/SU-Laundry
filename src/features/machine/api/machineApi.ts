import { db, delay, live, machinesIn } from '@/shared/api/mock/server';

export const machineApi = {
  getMachines: (roomId: string) => delay(machinesIn(roomId).map(live)),

  getMachine: (machineId: string) => {
    const m = db.machines.find((x) => x.machine_id === machineId);
    return delay(m && live(m));
  },

  /** 세탁기 상세에 필요한 맥락: 이전 사용자가 나인지, 내가 이미 요청했는지, 진행 중인 고장 신고 */
  getMachineContext: (machineId: string) => {
    const m = db.machines.find((x) => x.machine_id === machineId);
    const session = db.sessions.find((s) => s.session_id === m?.current_session_id);
    const myRequest = db.pickupRequests
      .filter((r) => r.session_id === session?.session_id && r.reporter_user_id === db.ME)
      .slice(-1)[0];
    const faultReport = db.faultReports
      .filter((r) => r.machine_id === machineId && r.status !== 'RESOLVED')
      .slice(-1)[0];
    return delay({
      machine: m && live(m),
      hasPreviousUser: !!session,
      isMine: session?.user_id === db.ME,
      myRequest,
      faultReport,
    });
  },
};
