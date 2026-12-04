import React, { useRef, useState } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  children: React.ReactNode;
}

export function MagneticButton({
  variant = 'primary',
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = buttonRef.current;
    if (el && window.matchMedia('(pointer: fine)').matches) {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      setOffset({ x: Math.max(-5, Math.min(5, dx * 0.12)), y: Math.max(-5, Math.min(5, dy * 0.15)) });
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  const hasDisplayOverride = /\b(hidden|flex|block|grid)\b/.test(className);
  const baseStyle =
    `${hasDisplayOverride ? '' : 'inline-flex '}items-center justify-center gap-2 whitespace-nowrap shrink-0 font-medium text-sm transition-all duration-150 ease-out rounded-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8F36B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101310] disabled:opacity-50 disabled:pointer-events-none`;

  const variantStyle =
    variant === 'primary'
      ? 'bg-[#A8F36B] text-[#0B0E0C] hover:bg-[#BBF786] shadow-[0_0_20px_-6px_rgba(168,243,107,0.45)] px-5 py-2.5 font-semibold'
      : variant === 'secondary'
        ? 'bg-[#181F1A] text-[#F2F5EF] border border-white/[0.12] hover:border-[#A8F36B]/50 hover:text-[#A8F36B] px-5 py-2.5'
        : 'bg-transparent text-[#9BA69A] hover:text-[#F2F5EF] px-4 py-2';

  return (
    <button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className={`${baseStyle} ${variantStyle} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
