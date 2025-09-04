import { useEffect, useCallback } from 'react';

export interface HotkeyConfig {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  action: () => void;
  description?: string;
  preventDefault?: boolean;
}

export interface HotkeyGroup {
  name: string;
  hotkeys: HotkeyConfig[];
}

export const useHotkeys = (hotkeys: HotkeyConfig[]) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const pressedKey = event.key.toLowerCase();
    
    for (const hotkey of hotkeys) {
      const keyMatch = hotkey.key.toLowerCase() === pressedKey;
      const ctrlMatch = hotkey.ctrl === event.ctrlKey;
      const shiftMatch = hotkey.shift === event.shiftKey;
      const altMatch = hotkey.alt === event.altKey;
      const metaMatch = hotkey.meta === event.metaKey;
      
      if (keyMatch && ctrlMatch && shiftMatch && altMatch && metaMatch) {
        if (hotkey.preventDefault !== false) {
          event.preventDefault();
        }
        hotkey.action();
        break;
      }
    }
  }, [hotkeys]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
};

// Предустановленные горячие клавиши
export const defaultHotkeys: HotkeyGroup[] = [
  {
    name: 'Навигация',
    hotkeys: [
      {
        key: 'h',
        ctrl: true,
        action: () => window.location.href = '/',
        description: 'Главная страница'
      },
      {
        key: 'p',
        ctrl: true,
        action: () => window.location.href = '/products',
        description: 'Товары'
      },
      {
        key: 'o',
        ctrl: true,
        action: () => window.location.href = '/orders',
        description: 'Заказы'
      },
      {
        key: 'i',
        ctrl: true,
        action: () => window.location.href = '/inventory',
        description: 'Остатки'
      },
      {
        key: 'c',
        ctrl: true,
        action: () => window.location.href = '/customers',
        description: 'Клиенты'
      },
      {
        key: 'a',
        ctrl: true,
        action: () => window.location.href = '/analytics',
        description: 'Аналитика'
      }
    ]
  },
  {
    name: 'Действия',
    hotkeys: [
      {
        key: 'n',
        ctrl: true,
        action: () => {
          // Открыть модальное окно создания
          const event = new CustomEvent('openCreateModal');
          window.dispatchEvent(event);
        },
        description: 'Создать новый элемент'
      },
      {
        key: 's',
        ctrl: true,
        action: () => {
          // Сохранить изменения
          const event = new CustomEvent('saveChanges');
          window.dispatchEvent(event);
        },
        description: 'Сохранить изменения'
      },
      {
        key: 'f',
        ctrl: true,
        action: () => {
          // Фокус на поиск
          const searchInput = document.querySelector('input[type="search"], input[placeholder*="поиск"]') as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
            searchInput.select();
          }
        },
        description: 'Поиск'
      },
      {
        key: 'Escape',
        action: () => {
          // Закрыть модальные окна
          const event = new CustomEvent('closeModals');
          window.dispatchEvent(event);
        },
        description: 'Закрыть/Отмена'
      }
    ]
  },
  {
    name: 'Тема',
    hotkeys: [
      {
        key: 't',
        ctrl: true,
        action: () => {
          // Переключить тему
          const event = new CustomEvent('toggleTheme');
          window.dispatchEvent(event);
        },
        description: 'Переключить тему'
      }
    ]
  }
];

// Хук для использования предустановленных горячих клавиш
export const useDefaultHotkeys = () => {
  const allHotkeys = defaultHotkeys.flatMap(group => group.hotkeys);
  useHotkeys(allHotkeys);
};

// Компонент для отображения справки по горячим клавишам
export const HotkeysHelp = () => {
  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 max-w-sm z-50">
      <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
        Горячие клавиши
      </h3>
      {defaultHotkeys.map((group, groupIndex) => (
        <div key={groupIndex} className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {group.name}
          </h4>
          {group.hotkeys.map((hotkey, hotkeyIndex) => (
            <div key={hotkeyIndex} className="flex justify-between items-center mb-1 text-sm">
              <span className="text-gray-600 dark:text-gray-400">
                {hotkey.description}
              </span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono text-gray-800 dark:text-gray-200">
                {[
                  hotkey.ctrl && 'Ctrl',
                  hotkey.shift && 'Shift',
                  hotkey.alt && 'Alt',
                  hotkey.meta && '⌘',
                  hotkey.key
                ].filter(Boolean).join(' + ')}
              </kbd>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}; 