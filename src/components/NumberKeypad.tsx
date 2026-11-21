import React, { useEffect } from 'react';
import { Delete } from 'lucide-react';

interface NumberKeypadProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
  maxLength?: number;
  disabled?: boolean;
}

export const NumberKeypad: React.FC<NumberKeypadProps> = ({
  value,
  onChange,
  onSubmit,
  maxLength = 6,
  disabled = false,
}) => {
  const appendDigit = (d: string) => {
    if (disabled) return;
    if (value.length >= maxLength) return;
    if (value === '0') {
      onChange(d);
    } else {
      onChange(value + d);
    }
  };

  const handleBackspace = () => {
    if (disabled) return;
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;
    onChange('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && onSubmit && value.length > 0) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="w-full max-w-xs mx-auto">
      <div className="mb-3 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-center shadow-inner">
        <span className="font-math text-3xl sm:text-4xl font-bold tracking-wider text-slate-900">
          {value ? Number(value).toLocaleString('en-US') : <span className="text-slate-300">?</span>}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => appendDigit(k)}
            className="min-h-[48px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-95 text-xl font-math font-bold text-slate-800 shadow-xs transition-transform disabled:opacity-50"
          >
            {k}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={handleClear}
          className="min-h-[48px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 active:scale-95 text-sm font-semibold text-slate-700 transition-transform disabled:opacity-50"
        >
          Clear
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => appendDigit('0')}
          className="min-h-[48px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-95 text-xl font-math font-bold text-slate-800 shadow-xs transition-transform disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleBackspace}
          aria-label="Backspace"
          className="min-h-[48px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-transform disabled:opacity-50"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
