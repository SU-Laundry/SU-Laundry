// 목 서버 공통 헬퍼. 각 기능의 api가 이 함수들로 목 DB를 조회한다.
// 백엔드가 생기면 기능별 api 파일을 fetch로 바꾸고 이 폴더(mock)는 지운다.
import type { Machine } from '@/shared/types';
import * as db from './db';
import { resetMockData, restoreMockData, saveMockData } from './persist';

export { db, resetMockData };

// 앱을 열 때 지난번 변경(예약·신고·수거 요청 등)을 시드 위에 다시 적용
restoreMockData();

/** 데이터를 바꾼 api는 응답 전에 호출 → localStorage에 저장 */
export const save = saveMockData;

/** 네트워크 지연 흉내 */
export const delay = <T,>(v: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(v), ms));

/**
 * 목 데이터는 항상 방금 통신한 것으로 간주한다 (페이지를 오래 열어둬도 '확인 중'으로 바뀌지 않게).
 * 실서버 연동 시: 센서 마지막 통신이 POLICY.sensorStaleSeconds 보다 오래되면 서버에서 UNKNOWN 처리.
 */
export const live = (m: Machine): Machine => ({ ...m, last_seen_at: new Date().toISOString() });

export const roomOf = (dormitoryId: string) => db.laundryRooms.find((r) => r.dormitory_id === dormitoryId);

/** 세탁실의 기기 — 세탁기 먼저, 그다음 건조기 (각각 번호순) */
export const machinesIn = (roomId: string) =>
  db.machines
    .filter((m) => m.laundry_room_id === roomId)
    .sort((a, b) => (a.machine_type === b.machine_type ? a.machine_number - b.machine_number : a.machine_type === 'WASHER' ? -1 : 1));

/** 내가 지금 쓰고 있는(마지막 세션이 나인) 세탁기 */
export const myMachineIn = (roomId: string) =>
  machinesIn(roomId).find((m) => db.sessions.find((s) => s.session_id === m.current_session_id)?.user_id === db.ME);
