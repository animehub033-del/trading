import type { ReactNode } from 'react';
import { useMouseGlow } from '../hooks/useMouseGlow';

interface CardProps {
  title: string;
  subtitle: string;
  meta: string;
  action?: ReactNode;
  status?: ReactNode;
  children: ReactNode;
}

export const Card = ({ title, subtitle, meta, action, status, children }: CardProps) => {
  const { glowStyle, handleMouseMove, handleMouseLeave } = useMouseGlow();

  return (
    <article className="card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={glowStyle}>
      <div className="card-header">
        <div>
          <p className="card-subtitle">{subtitle}</p>
          <h2>{title}</h2>
        </div>
        <div className="card-header-actions">
          <div className="card-meta">{meta}</div>
          {status}
          {action}
        </div>
      </div>
      <div className="card-body">{children}</div>
    </article>
  );
};
