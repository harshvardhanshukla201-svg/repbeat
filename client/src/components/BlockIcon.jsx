import { BarbellIcon, PersonSimpleRunIcon, PersonSimpleTaiChiIcon } from '@phosphor-icons/react';
import { BLOCK_ENERGY } from '../format.js';

/** A small dumbbell, tilted so it does not look like the barbell. Phosphor has none. */
function DumbbellIcon() {
  return (
    <svg viewBox="0 0 256 256" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <g transform="rotate(-40 128 128)">
        <rect x="80" y="112" width="96" height="32" />
        <rect x="24" y="64" width="64" height="128" rx="18" />
        <rect x="168" y="64" width="64" height="128" rx="18" />
      </g>
    </svg>
  );
}

// Run to warm up, barbell for heavy, dumbbell for light, stretch to cool down.
const ICONS = {
  warmup: PersonSimpleRunIcon,
  heavy: BarbellIcon,
  light: DumbbellIcon,
  cooldown: PersonSimpleTaiChiIcon,
};

/** The picture for a kind of block, on a tile in its energy colour. */
export default function BlockIcon({ type, tile = true }) {
  const Icon = ICONS[type];
  const icon = <Icon weight="fill" aria-hidden="true" />;
  return tile ? <span className={`tile energy-${BLOCK_ENERGY[type]}`}>{icon}</span> : icon;
}
