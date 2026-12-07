import { DEFAULT_PEAK, POLICY } from '@/shared/config/policy';
import { db, delay, machinesIn, roomOf, save } from '@/shared/api/mock/server';
import type { Reservation } from '@/shared/types';

export type ReservationError = 'ACTIVE_EXISTS' | 'TAKEN' | 'NOT_FOUND' | 'STARTED' | 'RESTRICTED' | 'UNAVAILABLE';

/** 노쇼 현황: 지금까지 센 횟수(제한 끝나면 0부터 다시), 예약 제한 중이면 해제 시각 */
export interface NoShowStatus {
  count: number;
  limit: number;
  restrictedUntil?: string;
}

/** 화면용 예약: 세탁기 번호 포함, 상태는 시간 경과까지 반영 */
export type ReservationView = Reservation & { machine_number: number };

/**
 * 예약 상태를 시간 기준으로 보정 (실서버에서는 서버가 처리할 일).
 * 예약 시작 후 Grace Time이 지나도 사용 시작이 없으면 미이용 자동 해제(N05).
 */
function effectiveStatus(r: Reservation, now = Date.now()): Reservation['reservation_status'] {
  const graceEnd = new Date(r.start_time).getTime() + POLICY.graceTimeMinutes * 60_000;
  if (r.reservation_status === 'BOOKED' && now > graceEnd) return 'AUTO_RELEASED';
  return r.reservation_status;
}

const toView = (r: Reservation): ReservationView => ({
  ...r,
  reservation_status: effectiveStatus(r),
  machine_number: db.machines.find((m) => m.machine_id === r.machine_id)?.machine_number ?? 0,
});

/**
 * 노쇼 패널티 계산 (실서버에서는 서버가 User.reservation_restriction_status로 관리).
 * 미이용 자동 해제가 POLICY.noShow.limit회 쌓이면 마지막 노쇼 시각부터 restrictDays일 동안 예약 불가,
 * 제한 기간이 끝나면 횟수는 0부터 다시 센다.
 */
function noShowStatus(now = Date.now()): NoShowStatus {
  const { limit, restrictDays } = POLICY.noShow;
  const times = db.reservations
    .filter((r) => r.user_id === db.ME && effectiveStatus(r, now) === 'AUTO_RELEASED')
    .map((r) => new Date(r.start_time).getTime() + POLICY.graceTimeMinutes * 60_000)
    .sort((a, b) => a - b);
  let count = 0;
  let until = 0;
  for (const t of times) {
    if (t < until) continue; // 제한 기간 중엔 예약 자체가 불가 — 방어적으로 무시
    count += 1;
    if (count >= limit) {
      until = t + restrictDays * 86_400_000;
      count = 0;
    }
  }
  return until > now ? { count: limit, limit, restrictedUntil: new Date(until).toISOString() } : { count, limit };
}

const myActiveReservation = () =>
  db.reservations.map(toView).find((r) => r.user_id === db.ME && (r.reservation_status === 'BOOKED' || r.reservation_status === 'CHECKED_IN'));

export const reservationApi = {
  /** 내 예약 내역 (현재 생활관 세탁실 기준), 최신순 */
  getMyReservations: (dormitoryId: string) => {
    const roomId = roomOf(dormitoryId)?.laundry_room_id;
    const inRoom = new Set(machinesIn(roomId ?? '').map((m) => m.machine_id));
    return delay(
      db.reservations
        .filter((r) => r.user_id === db.ME && inRoom.has(r.machine_id))
        .map(toView)
        .sort((a, b) => b.start_time.localeCompare(a.start_time)),
    );
  },

  /** 진행 중이거나 예정된 내 예약 (생활관 무관 — 동시에 1개만 허용) */
  getMyActiveReservation: () => delay(myActiveReservation()),

  /** 노쇼 횟수·예약 제한 여부 */
  getNoShowStatus: () => delay(noShowStatus()),

  /**
   * 예약하기 — 슬롯의 다음 시작 시각(지났으면 내일)으로 만든다.
   * 정책: 동시에 POLICY.maxActiveReservationsPerUser(1)개까지, 같은 세탁기·같은 시각 중복 불가,
   * 노쇼 누적으로 제한 중이면 불가, 점검 중인 기기는 불가.
   */
  createReservation: async (machineId: string, start: Date): Promise<ReservationView> => {
    if (noShowStatus().restrictedUntil) throw new Error('RESTRICTED' satisfies ReservationError);
    if (myActiveReservation()) throw new Error('ACTIVE_EXISTS' satisfies ReservationError);
    const machine = db.machines.find((m) => m.machine_id === machineId);
    if (!machine || machine.current_status === 'MAINTENANCE') throw new Error('UNAVAILABLE' satisfies ReservationError);
    const taken = db.reservations
      .map(toView)
      .some((r) => r.machine_id === machineId && r.start_time === start.toISOString() && r.reservation_status === 'BOOKED');
    if (taken) throw new Error('TAKEN' satisfies ReservationError);

    const r: Reservation = {
      reservation_id: `r-${Date.now()}`,
      user_id: db.ME,
      machine_id: machineId,
      start_time: start.toISOString(),
      end_time: new Date(start.getTime() + DEFAULT_PEAK.slotMinutes * 60_000).toISOString(),
      reservation_status: 'BOOKED',
    };
    db.reservations.push(r);
    save();
    // TODO(백엔드): 시작 POLICY.reservationReminderMinutes 전 N04 PUSH 예약
    return delay(toView(r), 300);
  },

  /** 예약 취소 — 시작 전에만 가능 (기획서 17.2) */
  cancelReservation: async (reservationId: string): Promise<ReservationView> => {
    const r = db.reservations.find((x) => x.reservation_id === reservationId);
    if (!r) throw new Error('NOT_FOUND' satisfies ReservationError);
    if (new Date(r.start_time).getTime() <= Date.now()) throw new Error('STARTED' satisfies ReservationError);
    r.reservation_status = 'CANCELLED';
    save();
    return delay(toView(r), 300);
  },
};
