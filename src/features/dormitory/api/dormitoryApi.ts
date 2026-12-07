import { db, delay, machinesIn, roomOf } from '@/shared/api/mock/server';
import { displayOf } from '@/features/machine/model/status';

export const dormitoryApi = {
  getDormitories: () => delay(db.dormitories),

  /** 생활관 선택 화면용 요약: 세탁기 수, 지금 사용 가능 수 */
  getDormitorySummaries: () =>
    delay(
      db.dormitories.map((d) => {
        const ms = machinesIn(roomOf(d.dormitory_id)?.laundry_room_id ?? '');
        return {
          ...d,
          total: ms.length,
          washers: ms.filter((m) => m.machine_type === 'WASHER').length,
          dryers: ms.filter((m) => m.machine_type === 'DRYER').length,
          available: ms.filter((m) => displayOf(m.current_status) === 'AVAILABLE').length,
        };
      }),
    ),

  /** 선택한 생활관의 세탁실 + 피크 정책 */
  getDormitoryContext: (dormitoryId: string) => {
    const dorm = db.dormitories.find((d) => d.dormitory_id === dormitoryId);
    const room = roomOf(dormitoryId);
    const policy = db.peakPolicies.find((p) => p.peak_policy_id === room?.peak_policy_id);
    return delay({ dorm, room, policy });
  },
};
