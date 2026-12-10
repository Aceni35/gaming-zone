import InstagramIcon from './InstagramIcon';

export default function Header({ instaHandle, instaUrl, hasNews }) {
  return (
    <header className="site-header">
      <div className="site-brand">
        <img src="/uploads/molo.jpg" alt="Gaming Zone" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', objectPosition: '50% 45%', boxShadow: '0 0 18px rgba(63,208,255,.35)' }} />
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 20, letterSpacing: '.06em', textTransform: 'uppercase' }}>Gaming Zone</div>
      </div>
      <nav className="site-nav">
        <a href="#map">Live map</a>
        {hasNews && <a href="#news">News</a>}
        <a href="#photos">Photos</a>
        <a href="#owners">Owners</a>
      </nav>
      <a href={instaUrl} target="_blank" rel="noopener noreferrer" className="site-insta" aria-label={`Instagram ${instaHandle}`}>
        <InstagramIcon />
        <span className="site-insta-handle">{instaHandle}</span>
      </a>
    </header>
  );
}
