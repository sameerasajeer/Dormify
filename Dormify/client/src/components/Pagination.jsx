import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  isDark = false
}) {
  if (totalPages <= 1) return null;

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Generate page numbers array with ellipsis
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) pages.push(i);
      }
      
      if (currentPage < totalPages - 2) pages.push('...');
      if (!pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  const bgBtn = isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff';
  const borderBtn = isDark ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-subtle)';
  const textColor = isDark ? '#ffffff' : '#1a1a1a';
  const subtextColor = isDark ? 'rgba(255, 255, 255, 0.5)' : '#666666';

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        marginTop: '2rem',
        paddingTop: '1.25rem',
        borderTop: `1px solid ${borderBtn}`,
      }}
    >
      <div style={{ fontSize: '0.85rem', color: subtextColor }}>
        Showing <strong style={{ color: textColor }}>{startItem}</strong> to{' '}
        <strong style={{ color: textColor }}>{endItem}</strong> of{' '}
        <strong style={{ color: textColor }}>{totalItems}</strong> records
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '8px',
            border: `1px solid ${borderBtn}`,
            backgroundColor: bgBtn,
            color: currentPage <= 1 ? subtextColor : textColor,
            fontSize: '0.825rem',
            fontWeight: 500,
            cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
            opacity: currentPage <= 1 ? 0.5 : 1,
            transition: 'all 0.2s',
          }}
        >
          <ChevronLeft size={15} />
          <span>Prev</span>
        </button>

        {getPageNumbers().map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`ellipsis-${idx}`} style={{ padding: '0.45rem 0.6rem', color: subtextColor, fontSize: '0.85rem' }}>
                ...
              </span>
            );
          }
          const isActive = p === currentPage;
          return (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange(p)}
              style={{
                minWidth: '36px',
                height: '36px',
                padding: '0 0.5rem',
                borderRadius: '8px',
                border: `1px solid ${isActive ? '#202020' : borderBtn}`,
                backgroundColor: isActive ? '#202020' : bgBtn,
                color: isActive ? '#FFFFFF' : textColor,
                fontSize: '0.825rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '8px',
            border: `1px solid ${borderBtn}`,
            backgroundColor: bgBtn,
            color: currentPage >= totalPages ? subtextColor : textColor,
            fontSize: '0.825rem',
            fontWeight: 500,
            cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
            opacity: currentPage >= totalPages ? 0.5 : 1,
            transition: 'all 0.2s',
          }}
        >
          <span>Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

