import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import type { Language } from '../types';

const FAVORITE_COPY: Record<
  Language,
  {
    add: string;
    remove: string;
    addedAnnounce: string;
    removedAnnounce: string;
  }
> = {
  en: {
    add: 'Save to favorites',
    remove: 'Remove from favorites',
    addedAnnounce: 'Saved to favorites',
    removedAnnounce: 'Removed from favorites',
  },
  fr: {
    add: 'Ajouter aux favoris',
    remove: 'Retirer des favoris',
    addedAnnounce: 'Ajouté aux favoris',
    removedAnnounce: 'Retiré des favoris',
  },
  de: {
    add: 'Zu Favoriten hinzufügen',
    remove: 'Aus Favoriten entfernen',
    addedAnnounce: 'Zu Favoriten hinzugefügt',
    removedAnnounce: 'Aus Favoriten entfernt',
  },
  es: {
    add: 'Guardar en favoritos',
    remove: 'Quitar de favoritos',
    addedAnnounce: 'Guardado en favoritos',
    removedAnnounce: 'Quitado de favoritos',
  },
  zh: {
    add: '加入收藏',
    remove: '取消收藏',
    addedAnnounce: '已加入收藏',
    removedAnnounce: '已取消收藏',
  },
  ar: {
    add: 'حفظ في المفضلة',
    remove: 'إزالة من المفضلة',
    addedAnnounce: 'تم الحفظ في المفضلة',
    removedAnnounce: 'تمت الإزالة من المفضلة',
  },
};

export function getFavoriteAnnouncement(
  productName: string,
  added: boolean,
  lang: Language
): string {
  const copy = FAVORITE_COPY[lang] || FAVORITE_COPY.en;
  return `${productName} — ${added ? copy.addedAnnounce : copy.removedAnnounce}`;
}

interface FavoriteButtonProps {
  productId: string;
  productName: string;
  isSaved: boolean;
  lang: Language;
  onToggle: (productId: string) => void;
  size?: 'overlay' | 'compact';
  className?: string;
}

export function FavoriteButton({
  productId,
  productName,
  isSaved,
  lang,
  onToggle,
  size = 'overlay',
  className = '',
}: FavoriteButtonProps) {
  const [popped, setPopped] = useState(false);
  const copy = FAVORITE_COPY[lang] || FAVORITE_COPY.en;

  useEffect(() => {
    if (!popped) return;
    const timer = window.setTimeout(() => setPopped(false), 180);
    return () => window.clearTimeout(timer);
  }, [popped]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPopped(true);
    onToggle(productId);
  };

  const sizeClass =
    size === 'compact'
      ? 'w-8 h-8'
      : 'w-10 h-10 sm:w-9 sm:h-9';

  const iconSize = size === 'compact' ? 'w-3.5 h-3.5' : 'w-[18px] h-[18px] sm:w-4 sm:h-4';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isSaved}
      aria-label={`${isSaved ? copy.remove : copy.add}: ${productName}`}
      title={isSaved ? copy.remove : copy.add}
      className={`${sizeClass} rounded-full flex items-center justify-center bg-[#FDFCF9]/95 backdrop-blur-xs border shadow-[0_4px_14px_rgba(24,29,21,0.12)] transition-[transform,background-color,border-color,color] duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A3423] focus-visible:ring-offset-1 motion-safe:active:scale-90 ${
        isSaved
          ? 'border-[#2A3423]/45 text-[#2A3423] bg-[#FDFCF9]'
          : 'border-[#181D15]/14 text-[#181D15] hover:bg-[#FDFCF9] hover:border-[#2A3423]/55 hover:text-[#2A3423]'
      } ${popped ? 'motion-safe:scale-110' : 'motion-safe:scale-100'} ${className}`}
    >
      <Heart
        className={`${iconSize} transition-colors duration-150 ${
          isSaved ? 'fill-[#2A3423] text-[#2A3423]' : 'text-current'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
