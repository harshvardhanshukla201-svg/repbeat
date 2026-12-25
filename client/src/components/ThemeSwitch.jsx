import { useState, useSyncExternalStore } from 'react';
import { MoonIcon, SunIcon } from '@phosphor-icons/react';

const root = document.documentElement;
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)');

function watchDevice(onChange) {
  deviceDark.addEventListener('change', onChange);
  return () => deviceDark.removeEventListener('change', onChange);
}

/**
 * Turns dark mode on or off, and remembers the choice in this browser. Until it
 * is used, RepBeat follows the device. index.html applies a saved choice early.
 */
export default function ThemeSwitch() {
  const [chosen, setChosen] = useState(root.style.colorScheme); // '' until the switch is used
  const deviceIsDark = useSyncExternalStore(watchDevice, () => deviceDark.matches);
  const dark = chosen ? chosen === 'dark' : deviceIsDark;

  function toggle() {
    const theme = dark ? 'light' : 'dark';
    root.style.colorScheme = theme; // every light-dark() colour in styles.css follows this
    localStorage.setItem('repbeat-theme', theme);
    setChosen(theme);
  }

  return (
    <button className="theme-switch" role="switch" aria-checked={dark} aria-label="Dark mode" onClick={toggle}>
      <span className="theme-label">Dark mode</span>
      <span className="switch-track">
        <span className="switch-knob">
          {dark ? <MoonIcon weight="fill" aria-hidden="true" /> : <SunIcon weight="fill" aria-hidden="true" />}
        </span>
      </span>
    </button>
  );
}
