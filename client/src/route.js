import { useEffect, useState } from 'react';
import { withTransition } from './transition.js';

// The page is kept in the address after the #, such as #/workouts/64ab.
// So Back, refresh and bookmarks all work.
const readRoute = () => {
  const [page = '', id] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'home', id };
};

export const navigate = (path) => {
  window.location.hash = `/${path}`;
};

/** The current page and the id in the address, updated when the address changes. */
export function useRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onChange = () => withTransition(() => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    });
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
