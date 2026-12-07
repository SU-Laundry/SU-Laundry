import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';

/** 탭 화면 공통 프레임: 헤더 고정 · 콘텐츠 스크롤 · 바텀 네비 고정 */
export function TabLayout() {
  return (
    <div className="app-frame">
      <Outlet />
      <BottomNav />
    </div>
  );
}

/** 상세/플로우 화면용 프레임 (바텀 네비 없음) */
export function StackLayout() {
  return (
    <div className="app-frame">
      <Outlet />
    </div>
  );
}
