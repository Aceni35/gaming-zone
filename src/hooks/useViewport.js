import { useEffect, useState } from 'react';

function read() {
  return { narrow: window.innerWidth < 640, compact: window.innerWidth < 1100 };
}

export function useViewport() {
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const onResize = () => setVp(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return vp;
}
