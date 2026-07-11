import { useCallback, useMemo, useState } from 'react';

export const useMouseGlow = () => {
  const [glow, setGlow] = useState({ x: 50, y: 50 });

  const handleMouseMove = useCallback((event: React.MouseEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setGlow({
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setGlow({ x: 50, y: 50 });
  }, []);

  const glowStyle = useMemo(
    () => ({
      ['--glow-x' as string]: `${glow.x}%`,
      ['--glow-y' as string]: `${glow.y}%`,
    }),
    [glow.x, glow.y],
  );

  return {
    glowStyle,
    handleMouseMove,
    handleMouseLeave,
  };
};
