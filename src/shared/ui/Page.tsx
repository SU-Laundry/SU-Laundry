import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

/** 화면 공통 골격: 고정 헤더 · 스크롤 콘텐츠 · 하단 고정 영역 */
export function Page({
  title,
  back,
  right,
  footer,
  children,
}: {
  title?: string;
  back?: boolean;
  right?: ReactNode;
  /** 하단 고정 영역 (주요 CTA 버튼 등) — 스크롤 영역 밖, safe-area 반영 */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <>
      <header className="app-header">
        {back && (
          <button
            aria-label="뒤로"
            onClick={() => navigate(-1)}
            style={{ border: 0, background: 'none', padding: 0, width: 44, height: 44, marginLeft: -12, display: 'grid', placeItems: 'center' }}
          >
            <ChevronLeft size={26} />
          </button>
        )}
        {title && <h1 style={{ flex: 1 }}>{title}</h1>}
        {right}
      </header>
      <main className="app-content">{children}</main>
      {footer && <footer className="app-footer">{footer}</footer>}
    </>
  );
}
