import { useRef, useEffect, useCallback } from 'react';

export const useAccessibility = () => {
  const focusTrapRef = useRef<HTMLDivElement>(null);
  const focusableElementsRef = useRef<HTMLElement[]>([]);

  // Получение всех фокусируемых элементов
  const getFocusableElements = useCallback(() => {
    if (!focusTrapRef.current) return [];
    
    return Array.from(
      focusTrapRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
      )
    ) as HTMLElement[];
  }, []);

  // Ловушка фокуса для модальных окон
  const setupFocusTrap = useCallback(() => {
    const focusableElements = getFocusableElements();
    if (focusableElements.length === 0) return;

    focusableElementsRef.current = focusableElements;
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    firstElement.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [getFocusableElements]);

  // Возврат фокуса к предыдущему элементу
  const returnFocus = useCallback(() => {
    const previousElement = document.querySelector('[data-previous-focus]') as HTMLElement;
    if (previousElement) {
      previousElement.focus();
      previousElement.removeAttribute('data-previous-focus');
    }
  }, []);

  // Сохранение текущего фокуса
  const saveFocus = useCallback(() => {
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement) {
      activeElement.setAttribute('data-previous-focus', 'true');
    }
  }, []);

  // Прокрутка к элементу
  const scrollToElement = useCallback((element: HTMLElement, behavior: ScrollBehavior = 'smooth') => {
    element.scrollIntoView({
      behavior,
      block: 'nearest',
      inline: 'nearest'
    });
  }, []);

  // Анимация для скринридеров
  const announceToScreenReader = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);

  // Проверка поддержки клавиатуры
  const isKeyboardUser = useCallback(() => {
    return document.body.classList.contains('keyboard-user');
  }, []);

  // Установка поддержки клавиатуры
  useEffect(() => {
    const handleKeyDown = () => {
      document.body.classList.add('keyboard-user');
    };

    const handleMouseDown = () => {
      document.body.classList.remove('keyboard-user');
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  return {
    focusTrapRef,
    setupFocusTrap,
    returnFocus,
    saveFocus,
    scrollToElement,
    announceToScreenReader,
    isKeyboardUser,
    getFocusableElements
  };
}; 