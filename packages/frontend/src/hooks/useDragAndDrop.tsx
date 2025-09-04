import { useState, useRef, useCallback } from 'react';

export interface DragItem {
  id: string;
  type: string;
  data?: any;
}

export interface DropZone {
  id: string;
  accepts: string[];
  onDrop: (item: DragItem) => void;
  onDragOver?: (item: DragItem) => void;
  onDragLeave?: () => void;
}

export const useDragAndDrop = () => {
  const [draggedItem, setDraggedItem] = useState<DragItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<HTMLDivElement>(null);

  const startDrag = useCallback((item: DragItem, event: React.DragEvent) => {
    setDraggedItem(item);
    setIsDragging(true);
    
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/json', JSON.stringify(item));
    }
  }, []);

  const endDrag = useCallback(() => {
    setDraggedItem(null);
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent, dropZone: DropZone) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    
    if (dropZone.onDragOver && draggedItem) {
      dropZone.onDragOver(draggedItem);
    }
  }, [draggedItem]);

  const handleDrop = useCallback((event: React.DragEvent, dropZone: DropZone) => {
    event.preventDefault();
    
    if (draggedItem && dropZone.accepts.includes(draggedItem.type)) {
      dropZone.onDrop(draggedItem);
    }
    
    endDrag();
  }, [draggedItem, endDrag]);

  const handleDragLeave = useCallback((dropZone: DropZone) => {
    if (dropZone.onDragLeave) {
      dropZone.onDragLeave();
    }
  }, []);

  return {
    draggedItem,
    isDragging,
    startDrag,
    endDrag,
    handleDragOver,
    handleDrop,
    handleDragLeave,
    dragRef
  };
};

// Компонент для перетаскиваемого элемента
export const DraggableItem: React.FC<{
  item: DragItem;
  children: React.ReactNode;
  className?: string;
}> = ({ item, children, className = '' }) => {
  const { startDrag, endDrag } = useDragAndDrop();

  return (
    <div
      draggable
      onDragStart={(e) => startDrag(item, e)}
      onDragEnd={endDrag}
      className={`cursor-move select-none ${className}`}
    >
      {children}
    </div>
  );
};

// Компонент для зоны сброса
export const DropZone: React.FC<{
  dropZone: DropZone;
  children: React.ReactNode;
  className?: string;
  isActive?: boolean;
}> = ({ dropZone, children, className = '', isActive = false }) => {
  const { handleDragOver, handleDrop, handleDragLeave } = useDragAndDrop();

  return (
    <div
      onDragOver={(e) => handleDragOver(e, dropZone)}
      onDrop={(e) => handleDrop(e, dropZone)}
      onDragLeave={() => handleDragLeave(dropZone)}
      className={`transition-all duration-200 ${
        isActive 
          ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

// Хук для сортируемого списка
export const useSortableList = <T extends { id: string }>(
  items: T[],
  onReorder: (items: T[]) => void
) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent, index: number) => {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newItems = [...items];
    const draggedItem = newItems[draggedIndex];
    newItems.splice(draggedIndex, 1);
    newItems.splice(index, 0, draggedItem);
    
    onReorder(newItems);
    setDraggedIndex(index);
  }, [draggedIndex, items, onReorder]);

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
  }, []);

  return {
    draggedIndex,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  };
}; 