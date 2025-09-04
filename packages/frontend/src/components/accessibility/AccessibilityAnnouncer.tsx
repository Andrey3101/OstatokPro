import React, { useEffect, useState } from 'react';

interface AccessibilityAnnouncerProps {
  message: string;
  priority?: 'polite' | 'assertive';
  clearAfter?: number;
}

export const AccessibilityAnnouncer: React.FC<AccessibilityAnnouncerProps> = ({
  message,
  priority = 'polite',
  clearAfter = 5000
}) => {
  const [announcements, setAnnouncements] = useState<Array<{
    id: string;
    message: string;
    priority: 'polite' | 'assertive';
  }>>([]);

  useEffect(() => {
    if (message) {
      const id = Date.now().toString();
      const newAnnouncement = { id, message, priority };
      
      setAnnouncements(prev => [...prev, newAnnouncement]);

      // Автоматически удаляем объявление
      setTimeout(() => {
        setAnnouncements(prev => prev.filter(a => a.id !== id));
      }, clearAfter);
    }
  }, [message, priority, clearAfter]);

  if (announcements.length === 0) return null;

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcements.map(announcement => (
        <div key={announcement.id}>
          {announcement.message}
        </div>
      ))}
    </div>
  );
};

// Хук для использования объявлений
export const useAccessibilityAnnouncement = () => {
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'polite' | 'assertive'>('polite');

  const announce = (msg: string, pri: 'polite' | 'assertive' = 'polite') => {
    setMessage(msg);
    setPriority(pri);
  };

  const announceSuccess = (msg: string) => announce(msg, 'polite');
  const announceError = (msg: string) => announce(msg, 'assertive');
  const announceInfo = (msg: string) => announce(msg, 'polite');

  return {
    message,
    priority,
    announce,
    announceSuccess,
    announceError,
    announceInfo
  };
}; 