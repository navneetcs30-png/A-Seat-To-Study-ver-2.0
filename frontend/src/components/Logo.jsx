import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Official A Seat To Study Logo Component
 * 
 * Powered by the official Lovely Professional University (LPU) NAAC A++ emblem
 * Brand Name: A Seat To Study
 * Tagline: "Find Your Space. Focus on Your Future."
 */
export default function Logo({
  variant = 'horizontal', // 'horizontal' | 'vertical' | 'mark-only'
  size = 'md',            // 'sm' | 'md' | 'lg' | 'xl'
  showTagline = false,
  showSubtext = true,
  showNaac = true,
  theme = 'dark',         // 'dark' (white text) | 'light' (dark text)
  clickable = true,
  className = '',
  onClick
}) {
  const { isAuthenticated, isAdmin } = useAuth();

  // Target route based on auth state
  const targetRoute = isAdmin ? '/admin/dashboard' : isAuthenticated ? '/dashboard' : '/';

  // Dimension mapping
  const sizeMap = {
    sm: { 
      mark: 'w-7 h-7', 
      title: 'text-sm font-black', 
      tagline: 'text-[9px]', 
      sub: 'text-[9px]',
      naac: 'text-[9px] px-1 py-0.2'
    },
    md: { 
      mark: 'w-8 h-8 sm:w-10 sm:h-10', 
      title: 'text-sm sm:text-lg font-black', 
      tagline: 'text-[10px] sm:text-[11px]', 
      sub: 'text-[10px] sm:text-xs',
      naac: 'text-[10px] px-1.5 py-0.5'
    },
    lg: { 
      mark: 'w-14 h-14 sm:w-16 sm:h-16', 
      title: 'text-xl sm:text-2xl font-black', 
      tagline: 'text-xs sm:text-sm', 
      sub: 'text-xs',
      naac: 'text-xs px-2 py-0.5'
    },
    xl: { 
      mark: 'w-20 h-20 sm:w-24 sm:h-24', 
      title: 'text-2xl sm:text-3xl font-black', 
      tagline: 'text-sm sm:text-base', 
      sub: 'text-xs sm:text-sm',
      naac: 'text-xs px-2.5 py-1'
    },
  };

  const currentSize = sizeMap[size] || sizeMap.md;
  const isDark = theme === 'dark';

  // Official Given LPU Circular Seal
  const LogoMark = (
    <div className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105 ${currentSize.mark}`}>
      {/* Outer subtle halo ring */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#F36F21]/30 to-sky-400/20 blur-xs -m-0.5" />
      <img
        src="/images/lpu-emblem.png"
        alt="Lovely Professional University Seal"
        className="w-full h-full object-contain rounded-full relative z-10 drop-shadow-md bg-white p-0.5 border border-slate-900/20"
      />
    </div>
  );

  // NAAC A++ Badge Pill
  const renderNaacBadge = (extraClasses = '') => showNaac && (
    <span className={`inline-flex items-center gap-1 rounded-md font-bold tracking-wider shadow-xs shrink-0 ${currentSize.naac} ${extraClasses} ${
      isDark 
        ? 'bg-slate-900/80 border border-slate-700/80 text-white' 
        : 'bg-slate-100 border border-slate-300 text-slate-800'
    }`}>
      <span className="opacity-90">NAAC</span>
      <span className="text-[#F36F21] font-black">A++</span>
    </span>
  );

  if (variant === 'mark-only') {
    if (clickable) {
      return (
        <Link
          to={targetRoute}
          aria-label="A Seat To Study Home"
          onClick={onClick}
          className={`inline-flex items-center ${className}`}
        >
          {LogoMark}
        </Link>
      );
    }
    return <div className={`inline-flex items-center ${className}`}>{LogoMark}</div>;
  }

  // Vertical layout (centered, e.g. login/register headers)
  if (variant === 'vertical') {
    const verticalContent = (
      <div className={`flex flex-col items-center text-center gap-2.5 ${className}`}>
        <div className="flex items-center justify-center gap-3">
          {LogoMark}
          {renderNaacBadge()}
        </div>

        <div className="flex flex-col items-center leading-tight">
          <span
            className={`${currentSize.title} tracking-tight ${
              isDark ? 'text-white drop-shadow-sm' : 'text-slate-900'
            }`}
          >
            A Seat To Study
          </span>

          {showSubtext && !showTagline && (
            <div
              className={`flex items-center gap-1 font-medium mt-1 ${currentSize.sub} ${
                isDark ? 'text-sky-200' : 'text-sky-700'
              }`}
            >
              <span>Lovely Professional University</span>
              <span className={isDark ? 'text-amber-300 font-semibold' : 'text-amber-600 font-semibold'}>
                • Campus Portal
              </span>
            </div>
          )}

          {showTagline && (
            <span
              className={`${currentSize.tagline} font-semibold italic tracking-wide mt-1 ${
                isDark ? 'text-sky-300 drop-shadow-xs' : 'text-sky-700'
              }`}
            >
              "Find Your Space. Focus on Your Future."
            </span>
          )}
        </div>
      </div>
    );

    if (clickable) {
      return (
        <Link
          to={targetRoute}
          onClick={onClick}
          aria-label="A Seat To Study Homepage"
          className="group inline-flex items-center outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl transition-opacity hover:opacity-95"
        >
          {verticalContent}
        </Link>
      );
    }
    return verticalContent;
  }

  // Horizontal layout (navbars, headers)
  const horizontalContent = (
    <div className={`flex items-center gap-2 sm:gap-3 min-w-0 ${className}`}>
      {LogoMark}

      <div className="flex flex-col leading-tight items-start min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
          <span
            className={`${currentSize.title} tracking-tight truncate ${
              isDark ? 'text-white drop-shadow-sm' : 'text-slate-900'
            }`}
          >
            A Seat To Study
          </span>
          {renderNaacBadge('hidden sm:inline-flex')}
        </div>

        {showSubtext && !showTagline && (
          <div
            className={`hidden sm:flex items-center gap-1 font-medium ${currentSize.sub} ${
              isDark ? 'text-sky-200' : 'text-sky-700'
            }`}
          >
            <span>Lovely Professional University</span>
            <span className={isDark ? 'text-amber-300 font-semibold' : 'text-amber-600 font-semibold'}>
              • Space Availability
            </span>
          </div>
        )}

        {showTagline && (
          <span
            className={`hidden sm:inline ${currentSize.tagline} font-semibold italic tracking-wide mt-0.5 ${
              isDark ? 'text-sky-300 drop-shadow-xs' : 'text-sky-700'
            }`}
          >
            Find Your Space. Focus on Your Future.
          </span>
        )}
      </div>
    </div>
  );

  if (clickable) {
    return (
      <Link
        to={targetRoute}
        onClick={onClick}
        aria-label="A Seat To Study Homepage"
        className="group inline-flex items-center min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl transition-opacity hover:opacity-95"
      >
        {horizontalContent}
      </Link>
    );
  }

  return horizontalContent;
}