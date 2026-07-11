import { useMemo, useState, type ReactNode } from 'react';
import { Navigation } from './Navigation';

interface AppShellProps {
  navigationItems: Array<{ id: string; label: string }>;
  activeItemId: string;
  onNavigate: (itemId: string) => void;
  children: ReactNode;
}

export const AppShell = ({ navigationItems, activeItemId, onNavigate, children }: AppShellProps) => {
  const [navGlow] = useState({ x: 50, y: 50 });

  const navStyle = useMemo(
    () => ({
      ['--glow-x' as string]: `${navGlow.x}%`,
      ['--glow-y' as string]: `${navGlow.y}%`,
    }),
    [navGlow.x, navGlow.y],
  );

  return (
    <div className="app-shell" style={navStyle}>
      <Navigation items={navigationItems} activeItemId={activeItemId} onNavigate={onNavigate}>
        <div className="app-shell__content">{children}</div>
      </Navigation>
    </div>
  );
};
