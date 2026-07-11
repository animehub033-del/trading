import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  fullWidth?: boolean;
}

export const Button = ({ children, fullWidth = false, className = '', ...props }: ButtonProps) => {
  return (
    <button
      type="button"
      className={`primary-button${fullWidth ? ' full-width' : ''}${className ? ` ${className}` : ''}`}
      {...props}
    >
      {children}
    </button>
  );
};
