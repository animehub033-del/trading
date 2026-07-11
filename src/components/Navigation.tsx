import type { ReactNode } from 'react';

interface NavigationItem {
  id: string;
  label: string;
}

interface NavigationProps {
  items: NavigationItem[];
  activeItemId: string;
  onNavigate: (itemId: string) => void;
  children?: ReactNode;
}

export const Navigation = ({ items, activeItemId, onNavigate, children }: NavigationProps) => {
  return (
    <nav className="app-navigation" aria-label="Application navigation">
      <div className="app-navigation__items">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`app-navigation__link${item.id === activeItemId ? ' is-active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {children}
    </nav>
  );
};
