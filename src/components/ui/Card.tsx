import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'base' | 'feature' | 'feature-dark' | 'course' | 'cert' | 'pricing' | 'pricing-featured';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'base', className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`card card-${variant} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
