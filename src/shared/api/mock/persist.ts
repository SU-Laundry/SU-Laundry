// 목 데이터 저장 — 사용자가 바꾼 것만 localStorage에 남긴다.
//
// 기본(시드) 데이터는 "지금부터 N분 전" 기준으로 매번 새로 만들어야 시연 장면이 자연스럽다
// (통째로 저장하면 다음 날 '사용 중'이 하루째 돌고 있게 됨). 그래서 시드는 그대로 두고,
// 시드와 달라진 부분(만든 예약·취소, 고장 신고, 수거 요청, 그로 생긴 알림)만 저장했다가
// 앱을 열 때 시드 위에 다시 적용한다.
import type { AppNotification, FaultReport, PickupRequest, Reservation } from '@/shared/types';
import * as db from './db';

const KEY = 'su-laundry:mock-data';
const VERSION = 1;

interface Saved {
  v: typeof VERSION;
  /** 사용자가 만든 예약 (상태 포함) */
  reservations: Reservation[];
  /** 시드 예약 중 상태가 바뀐 것 (예: 취소) */
  reservationStatus: Record<string, Reservation['reservation_status']>;
  faultReports: FaultReport[];
  pickupRequests: PickupRequest[];
  /** 새로 생긴 알림 (최신순) */
  notifications: AppNotification[];
}

// 시드 상태를 기억해 두고 저장할 때 비교한다
const seedReservationStatus = new Map(db.reservations.map((r) => [r.reservation_id, r.reservation_status]));
const seedFaultIds = new Set(db.faultReports.map((r) => r.report_id));
const seedPickupIds = new Set(db.pickupRequests.map((r) => r.request_id));
const seedNotificationIds = new Set(db.notifications.map((n) => n.id));

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined; // 프라이빗 모드 등 — 저장 없이 메모리로만 동작
  }
}

/** 시드 위에 저장된 변경을 적용 (앱 시작 시 한 번) */
export function restoreMockData() {
  let saved: Saved | undefined;
  try {
    const raw = storage()?.getItem(KEY);
    if (raw) saved = JSON.parse(raw) as Saved;
  } catch {
    saved = undefined;
  }
  if (!saved || saved.v !== VERSION) {
    if (saved) storage()?.removeItem(KEY); // 예전 형식은 버린다
    return;
  }

  for (const r of saved.reservations ?? []) {
    if (!db.reservations.some((x) => x.reservation_id === r.reservation_id)) db.reservations.push(r);
  }
  for (const [id, status] of Object.entries(saved.reservationStatus ?? {})) {
    const r = db.reservations.find((x) => x.reservation_id === id);
    if (r) r.reservation_status = status;
  }

  // 수거 요청 → 해당 세션이 아직 그 기기의 마지막 세션이면 '사용 완료'로 되돌린 상태 유지
  for (const p of saved.pickupRequests ?? []) {
    db.pickupRequests.push(p);
    const m = db.machines.find((x) => x.machine_id === p.machine_id);
    if (m && m.current_session_id === p.session_id && m.current_status !== 'IN_USE' && m.current_status !== 'MAINTENANCE') {
      m.current_status = 'WAITING_PICKUP';
    }
  }

  // 고장 신고 → 처리 전이면 '점검 중' (수거 요청보다 나중에 적용해 점검 중이 우선)
  for (const f of saved.faultReports ?? []) {
    db.faultReports.push(f);
    const m = db.machines.find((x) => x.machine_id === f.machine_id);
    if (m && f.status !== 'RESOLVED') {
      m.current_status = 'MAINTENANCE';
      m.maintenance_since = f.reported_at;
      m.started_at = undefined;
    }
  }

  db.notifications.unshift(...(saved.notifications ?? []).filter((n) => !seedNotificationIds.has(n.id)));
}

/** 시드와 달라진 부분을 저장. api에서 데이터를 바꾼 뒤 호출한다. */
export function saveMockData() {
  const reservationStatus: Saved['reservationStatus'] = {};
  for (const r of db.reservations) {
    const seed = seedReservationStatus.get(r.reservation_id);
    if (seed && seed !== r.reservation_status) reservationStatus[r.reservation_id] = r.reservation_status;
  }
  const saved: Saved = {
    v: VERSION,
    reservations: db.reservations.filter((r) => !seedReservationStatus.has(r.reservation_id)),
    reservationStatus,
    // 신고 사진(data URL)은 용량이 커서 저장하지 않는다 — 접수 뒤엔 화면에 쓰이지 않음
    faultReports: db.faultReports.filter((r) => !seedFaultIds.has(r.report_id)).map((r) => ({ ...r, photo_urls: [] })),
    pickupRequests: db.pickupRequests.filter((r) => !seedPickupIds.has(r.request_id)),
    notifications: db.notifications.filter((n) => !seedNotificationIds.has(n.id)),
  };
  try {
    storage()?.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* 용량 초과 등 — 이번 변경은 메모리에만 남는다 */
  }
}

/** 저장된 변경을 지우고 처음 상태로 (마이 > 데모 데이터 초기화) */
export function resetMockData() {
  storage()?.removeItem(KEY);
}
