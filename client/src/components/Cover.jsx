import { useState } from 'react';

/** An album cover. It shows nothing if there is no picture or it will not load. */
export default function Cover({ url, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (!url || url === failedUrl) return null;
  // The song title is always next to it, so the picture needs no description.
  return <img className={`cover ${className}`} src={url} alt="" loading="lazy" onError={() => setFailedUrl(url)} />;
}
