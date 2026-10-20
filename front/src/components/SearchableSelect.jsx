import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { filterCategories } from '../utils/categories';

export default function SearchableSelect({ label, value, onChange, options, icon: Icon, placeholder, searchPlaceholder, helper, required = false }) {
  const id = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const controlRef = useRef(null);
  const listRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showError, setShowError] = useState(false);
  const [menuLayout, setMenuLayout] = useState({ above: false, maxHeight: 240 });
  const selected = options.find((option) => option.value === value);
  const matches = options.filter((option) => filterCategories([`${option.label} ${option.description || ''} ${option.value}`], query).length > 0);
  const validationMessage = required && !selected ? 'Escolha uma opção da lista para continuar.' : '';

  useEffect(() => {
    inputRef.current?.setCustomValidity(validationMessage);
  }, [validationMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const positionMenu = () => {
      const control = controlRef.current;
      if (!control) return;
      const bounds = control.getBoundingClientRect();
      let top = window.visualViewport?.offsetTop || 0;
      let bottom = top + (window.visualViewport?.height || window.innerHeight);
      for (let parent = control.parentElement; parent; parent = parent.parentElement) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) {
          const parentBounds = parent.getBoundingClientRect();
          top = Math.max(top, parentBounds.top);
          bottom = Math.min(bottom, parentBounds.bottom);
        }
      }
      const below = bottom - bounds.bottom - 8;
      const above = bounds.top - top - 8;
      const openAbove = below < 200 && above > below;
      setMenuLayout({ above: openAbove, maxHeight: Math.max(80, Math.min(240, (openAbove ? above : below) - 42)) });
    };
    positionMenu();
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', positionMenu, true);
    window.visualViewport?.addEventListener('resize', positionMenu);
    return () => {
      window.removeEventListener('resize', positionMenu);
      window.removeEventListener('scroll', positionMenu, true);
      window.visualViewport?.removeEventListener('resize', positionMenu);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen, query]);

  const open = () => {
    setQuery('');
    setActiveIndex(options.findIndex((option) => option.value === value));
    setIsOpen(true);
  };
  const select = (option) => {
    onChange(option.value);
    setShowError(false);
    setIsOpen(false);
    setQuery('');
  };
  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        open();
        setActiveIndex(event.key === 'ArrowDown' ? 0 : options.length - 1);
      } else {
        setActiveIndex((index) => {
          if (!matches.length) return -1;
          if (index < 0) return event.key === 'ArrowDown' ? 0 : matches.length - 1;
          return (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
        });
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (isOpen && matches[activeIndex]) select(matches[activeIndex]);
      else if (!isOpen) open();
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
    } else if (event.key === 'Tab') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-[13px] font-bold text-slate-700">
        {label}{required && <span aria-hidden="true" className="ml-1 text-brand-700">*</span>}
      </label>
      <div ref={controlRef} className="relative">
        <div className={`flex min-h-12 items-center rounded-xl border bg-white transition-all ${showError && validationMessage ? 'border-rose-400 ring-2 ring-rose-100' : `focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100/70 ${isOpen ? 'border-brand-500 ring-4 ring-brand-100/70' : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'}`} `}>
          <span className={`ml-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isOpen ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
            {isOpen ? <Search aria-hidden="true" size={16} /> : <Icon aria-hidden="true" size={16} />}
          </span>
          <input
            ref={inputRef}
            id={id}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={`${id}-options`}
            aria-autocomplete="list"
            aria-activedescendant={isOpen && activeIndex >= 0 && matches[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
            aria-required={required}
            aria-invalid={showError && Boolean(validationMessage)}
            aria-describedby={`${id}-help`}
            autoComplete="off"
            spellCheck={false}
            value={isOpen ? query : selected?.label || ''}
            placeholder={isOpen ? searchPlaceholder : placeholder}
            title={!isOpen ? selected?.label : undefined}
            onFocus={open}
            onClick={() => { if (!isOpen) open(); }}
            onBlur={() => setIsOpen(false)}
            onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); setIsOpen(true); }}
            onKeyDown={handleKeyDown}
            onInvalid={(event) => { event.preventDefault(); setShowError(true); inputRef.current?.focus(); open(); }}
            className="min-w-0 w-full bg-transparent px-2.5 py-3 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 outline-none!"
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={`${isOpen ? 'Fechar' : 'Abrir'} opções de ${label.toLocaleLowerCase('pt-BR')}`}
            aria-expanded={isOpen}
            aria-controls={`${id}-options`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => { if (isOpen) setIsOpen(false); else { inputRef.current?.focus(); open(); } }}
            className="mr-1 flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-brand-700"
          >
            <ChevronDown aria-hidden="true" size={17} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {isOpen && (
          <div className={`absolute inset-x-0 z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 ${menuLayout.above ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
            <div role="status" className="border-b border-slate-100 px-3.5 py-2.5 text-[11px] font-semibold text-slate-500">
              {matches.length ? `${matches.length} ${matches.length === 1 ? 'opção disponível' : 'opções disponíveis'}` : 'Nenhum resultado'}
            </div>
            <div ref={listRef} id={`${id}-options`} role="listbox" aria-label={label} style={{ maxHeight: menuLayout.maxHeight }} className="overflow-y-auto overscroll-contain p-1.5">
              {matches.map((option, index) => (
                <div
                  id={`${id}-option-${index}`}
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(option)}
                  onMouseMove={() => { if (index !== activeIndex) setActiveIndex(index); }}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${option.value === value ? 'bg-brand-50 text-brand-800' : index === activeIndex ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{option.label}</span>
                    {option.description && <span className="mt-0.5 block text-xs font-normal text-slate-500">{option.description}</span>}
                  </span>
                  {option.value === value && <Check size={17} aria-hidden="true" className="shrink-0 text-brand-700" />}
                </div>
              ))}
              {matches.length === 0 && <div className="px-3 py-5 text-center text-sm text-slate-500"><Search aria-hidden="true" size={20} className="mx-auto mb-2 text-slate-300" /><p>Nenhuma opção encontrada.</p><p className="mt-1 text-xs">Tente outro termo ou apague a busca.</p></div>}
            </div>
          </div>
        )}
      </div>
      <p id={`${id}-help`} role={showError && validationMessage ? 'alert' : undefined} className={`mt-2 text-xs leading-relaxed ${showError && validationMessage ? 'text-rose-600' : 'text-slate-500'}`}>
        {showError && validationMessage ? validationMessage : helper}
      </p>
    </div>
  );
}
