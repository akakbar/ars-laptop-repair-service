import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  fullWidth?: boolean;
  isSearchPill?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ fullWidth, isSearchPill, className = '', ...props }, ref) => {
    const baseClass = isSearchPill ? 'search-pill' : 'input';
    return (
      <input
        ref={ref}
        className={`${baseClass} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
