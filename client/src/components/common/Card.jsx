import React from 'react';

export const Card = ({ children, className = '', hoverable = false, onClick }) => {
  const baseStyle =
    'bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 md:p-6 shadow-xs';
  const hoverStyle = hoverable
    ? 'hover:shadow-md hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-150 cursor-pointer'
    : '';

  return (
    <div onClick={onClick} className={`${baseStyle} ${hoverStyle} ${className}`}>
      {children}
    </div>
  );
};
