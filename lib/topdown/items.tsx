// Power-up items, first drawn for Town sweep and shared with its sprite
// sheets. Drawn centred on the origin, in world units.

import type {FC} from 'react';

export type ItemKind = 'rapid' | 'triple' | 'star' | 'repair';

export const ITEM_LOOK: Record<ItemKind, {color: string; light: string; label: string}> = {
  rapid: {color: '#ff9a2e', light: '#ffd39a', label: 'RAPID FIRE'},
  triple: {color: '#b56cff', light: '#e2c4ff', label: 'TRIPLE SHOT'},
  star: {color: '#ffcf2e', light: '#fff0a8', label: 'BONUS STAR'},
  repair: {color: '#2ecc71', light: '#a8f5c8', label: 'REPAIR'},
};

/** The white symbol on an item's badge. */
export const ItemIcon: FC<{kind: ItemKind}> = ({kind}) => {
  if (kind === 'rapid') return <polygon points="2,-9 -5,1 0,1 -2,9 5,-1 0,-1" fill="#fff" />;
  if (kind === 'triple')
    return (
      <g fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="-6,-2 0,-8 6,-2" />
        <polyline points="-6,4 0,-2 6,4" />
        <polyline points="-6,10 0,4 6,10" transform="translate(0 -3)" />
      </g>
    );
  if (kind === 'repair')
    return (
      <g fill="#fff">
        <rect x={-2.5} y={-8} width={5} height={16} rx={1} />
        <rect x={-8} y={-2.5} width={16} height={5} rx={1} />
      </g>
    );
  const pts = Array.from({length: 10}, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 4 : 9.5;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(' ');
  return <polygon points={pts} fill="#fff" />;
};

/** The hexagonal badge outline behind an item's icon. */
export const ITEM_BADGE_POINTS = '0,-15 13,-7.5 13,7.5 0,15 -13,7.5 -13,-7.5';
