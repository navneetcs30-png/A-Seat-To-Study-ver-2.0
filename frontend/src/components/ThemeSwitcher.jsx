import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Refined Light / Dark Mode Switcher
 *
 * Variants:
 * - 'icon': Compact h-9 w-9 icon button for dense app navbars
 * - 'segmented': Clean Light / Dark segmented control for headers
 * - 'pill': Compact icon + optional label button
 */
export default function ThemeSwitcher({
  variant = 'icon',
  className = '',
  showLabel = false,
}) {
  const { isDarkMode, setTheme, toggleTheme } = useTheme();

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label="Color theme"
        className={`inline-flex items-center p-1 rounded-xl border shrink-0 transition-colors ${
          isDarkMode
            ? 'bg-slate-900/80 border-slate-700/80 text-slate-300'
            : 'bg-white/90 border-slate-300/90 text-slate-600 shadow-xs'
        } ${className}`}
      >
        <button
          type="button"
          onClick={() => setTheme('light')}
          aria-pressed={!isDarkMode}
          aria-label="Switch to light mode"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            !isDarkMode
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Light</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme('dark')}
          aria-pressed={isDarkMode}
          aria-label="Switch to dark mode"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            isDarkMode
              ? 'bg-sky-500 text-slate-950 shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dark</span>
        </button>
      </div>
    );
  }

  if (variant === 'pill' && showLabel) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
        title={`Switch to ${isDarkMode ? 'Light' : 'Dark'} Mode`}
        className={`inline-flex items-center gap-2 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
          isDarkMode
            ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700/80'
            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-2xs'
        } ${className}`}
      >
        {isDarkMode ? (
          <Sun className="w-4 h-4 text-amber-400 shrink-0" />
        ) : (
          <Moon className="w-4 h-4 text-slate-600 shrink-0" />
        )}
        <span>{isDarkMode ? 'Light' : 'Dark'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDarkMode ? 'Light' : 'Dark'} Mode`}
      className={`inline-flex items-center justify-center h-9 w-9 rounded-xl border transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isDarkMode
          ? 'bg-slate-800/80 hover:bg-slate-700 text-amber-300 border-slate-700'
          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
      } ${className}`}
    >
      {isDarkMode ? (
        <Sun className="w-4 h-4" />
      ) : (
        <Moon className="w-4 h-4" />
      )}
    </button>
  );
}