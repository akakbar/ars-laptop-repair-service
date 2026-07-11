import React from 'react';

export interface TabsProps {
  tabs: string[];
  activeTab: string;
  onChange: (tab: string) => void;
  variant?: 'pill' | 'segmented';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, variant = 'segmented', className = '' }) => {
  return (
    <div className={`tabs tabs-${variant} ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab}
          className={`tab-item ${activeTab === tab ? 'active' : ''}`}
          onClick={() => onChange(tab)}
        >
          {tab}
        </button>
      ))}
    </div>
  );
};
