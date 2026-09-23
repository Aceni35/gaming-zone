import { useRef, useState } from 'react';

const KEY = (id) => `gz-image-slot:${id}`;

function readStored(id) {
  try { return localStorage.getItem(KEY(id)); } catch { return null; }
}

/** Image placeholder: click or drop an image to fill it. Saved in this browser only. */
export default function ImageSlot({ id, placeholder, src: initialSrc, className = '' }) {
  const [src, setSrc] = useState(() => readStored(id) || initialSrc || null);
  const [over, setOver] = useState(false);
  const inputRef = useRef(null);

  const loadFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSrc(reader.result);
      try { localStorage.setItem(KEY(id), reader.result); } catch { /* too large for storage: keep for this session only */ }
    };
    reader.readAsDataURL(file);
  };

  const clear = (e) => {
    e.stopPropagation();
    setSrc(initialSrc || null);
    try { localStorage.removeItem(KEY(id)); } catch { /* ignore */ }
  };

  return (
    <div
      className={`image-slot ${src ? '' : 'is-empty'} ${over ? 'is-over' : ''} ${className}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); loadFile(e.dataTransfer.files[0]); }}
    >
      {src ? <img src={src} alt="" /> : <span>{placeholder}</span>}
      {src && src !== initialSrc && <button className="slot-clear" onClick={clear}>Remove</button>}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => loadFile(e.target.files[0])} />
    </div>
  );
}
