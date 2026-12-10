import { useCallback, useEffect, useRef, useState } from 'react';
import { NEWS_BUCKET, MAX_NEWS_IMAGES, newsImageUrl, newsImages } from '../lib/supabase';
import { formatNewsDate } from '../components/News';
import { compressImage } from './image';
import { Switch, ConfirmDialog } from './ui';

const EMPTY = { title: '', body: '', published: true, images: [] };

// <input type="datetime-local"> works in local time without a timezone.
function toLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}


export default function NewsTab({ sb }) {
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(null); // null | post being edited (no id = new)
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: err } = await sb.from('news').select('*').order('published_at', { ascending: false });
    if (err) setError('Could not load news.');
    else setPosts(data);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  // Post waiting for delete confirmation; `lastPending` keeps the dialog's text while it animates out.
  const [pending, setPending] = useState(null);
  const [lastPending, setLastPending] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const askDelete = (post) => { setPending(post); setLastPending(post); };
  const cancelDelete = useCallback(() => setPending(null), []);

  const remove = async () => {
    const post = pending;
    if (!post) return;
    setDeleting(true);
    const { error: err } = await sb.from('news').delete().eq('id', post.id);
    if (err) {
      setDeleting(false);
      setPending(null);
      return setError('Could not delete the post.');
    }
    const paths = newsImages(post);
    if (paths.length) await sb.storage.from(NEWS_BUCKET).remove(paths);
    setPosts((prev) => prev.filter((p) => p.id !== post.id));
    setDeleting(false);
    setPending(null);
  };

  if (editing) {
    return <Editor sb={sb} post={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  }

  return (
    <div className="gza-news">
      <div className="gza-news-head">
        <h2>News posts</h2>
        <button type="button" className="gza-btn gza-btn-primary" onClick={() => setEditing({ ...EMPTY, published_at: new Date().toISOString() })}>+ New post</button>
      </div>
      {error && <div className="gza-error" role="alert">{error}</div>}
      {posts.length === 0 && <p className="gza-note">No posts yet. The News section stays hidden on the site until you publish one.</p>}
      <ul className="gza-news-list">
        {posts.map((p, i) => {
          const scheduled = p.published && new Date(p.published_at) > new Date();
          const imgs = newsImages(p);
          return (
            <li key={p.id} className="gza-news-item" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <span className="gza-news-thumb">
                {imgs.length ? <img src={newsImageUrl(imgs[0])} alt="" loading="lazy" /> : null}
                {imgs.length > 1 && <span className="gza-news-thumb-count">+{imgs.length - 1}</span>}
              </span>
              <div className="gza-news-info">
                <div className="gza-news-title">{p.title}</div>
                <div className="gza-news-meta">
                  <span className={`gza-tag${p.published && !scheduled ? ' is-live' : ''}`}>{!p.published ? 'Draft' : scheduled ? 'Scheduled' : 'Published'}</span>
                  {formatNewsDate(p.published_at)}
                  {imgs.length > 0 && <span>· {imgs.length} {imgs.length === 1 ? 'photo' : 'photos'}</span>}
                </div>
              </div>
              <div className="gza-news-actions">
                <button type="button" className="gza-btn gza-btn-small" onClick={() => setEditing(p)}>Edit</button>
                <button type="button" className="gza-btn gza-btn-small gza-btn-danger" onClick={() => askDelete(p)}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={pending != null}
        title="Delete this post?"
        message={lastPending ? `"${lastPending.title}" and its photos will be removed from the website. This can't be undone.` : ''}
        busy={deleting}
        onConfirm={remove}
        onCancel={cancelDelete}
      />
    </div>
  );
}

let tempId = 0;

function Editor({ sb, post, onCancel, onSaved }) {
  const [form, setForm] = useState({
    title: post.title, body: post.body,
    published: post.published, published_at: toLocalInput(post.published_at),
  });
  // Photos in display order: saved ones ({ path }) and new ones ({ file, preview }). The first is the cover.
  const [photos, setPhotos] = useState(() => newsImages(post).map((path) => ({ key: path, path, preview: newsImageUrl(path) })));
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Free the local previews of new photos when leaving the editor.
  useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.preview)), []);

  const addFiles = (fileList) => {
    const files = [...(fileList || [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const room = MAX_NEWS_IMAGES - photos.length;
    if (room <= 0) return setError(`A post can have up to ${MAX_NEWS_IMAGES} photos.`);
    setError(files.length > room ? `Only ${room} more photo${room === 1 ? '' : 's'} fit (max ${MAX_NEWS_IMAGES}).` : '');
    setPhotos((prev) => [...prev, ...files.slice(0, room).map((file) => ({ key: `new-${tempId++}`, file, preview: URL.createObjectURL(file) }))]);
  };

  const removePhoto = (key) => setPhotos((prev) => {
    const p = prev.find((x) => x.key === key);
    if (p?.file) URL.revokeObjectURL(p.preview);
    return prev.filter((x) => x.key !== key);
  });
  const move = (i, dir) => setPhotos((prev) => {
    const j = i + dir;
    if (j < 0 || j >= prev.length) return prev;
    const next = [...prev];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return setError('Title and text are required.');
    setError('');
    const uploaded = [];
    const newOnes = photos.filter((p) => p.file);
    try {
      const paths = [];
      let done = 0;
      setProgress(newOnes.length ? `Uploading photos 0/${newOnes.length}…` : 'Saving…');
      for (const p of photos) {
        if (p.path) { paths.push(p.path); continue; }
        const blob = await compressImage(p.file);
        const path = `${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
        const { error: upErr } = await sb.storage.from(NEWS_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
        if (upErr) throw upErr;
        uploaded.push(path);
        paths.push(path);
        setProgress(`Uploading photos ${++done}/${newOnes.length}…`);
      }
      setProgress('Saving…');
      const row = {
        title: form.title.trim().slice(0, 120),
        body: form.body.trim().slice(0, 5000),
        link_url: null,
        link_label: null,
        published: form.published,
        published_at: new Date(form.published_at).toISOString(),
        images: paths,
        image_path: paths[0] || null,
        updated_at: new Date().toISOString(),
      };
      const { error: saveErr } = post.id
        ? await sb.from('news').update(row).eq('id', post.id)
        : await sb.from('news').insert(row);
      if (saveErr) throw saveErr;
      // Photos taken out of the post: free the space.
      const removed = newsImages(post).filter((p) => !paths.includes(p));
      if (removed.length) await sb.storage.from(NEWS_BUCKET).remove(removed);
      onSaved();
    } catch (err) {
      console.error('[admin] news save failed', err);
      if (uploaded.length) sb.storage.from(NEWS_BUCKET).remove(uploaded);
      setError('Could not save the post. Please try again.');
      setProgress(null);
    }
  };

  const busy = progress != null;
  return (
    <form className="gza-editor" onSubmit={save}>
      <div className="gza-news-head">
        <h2>{post.id ? 'Edit post' : 'New post'}</h2>
        <button type="button" className="gza-btn gza-btn-small" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
      <label className="gza-field"><span>Title</span><input value={form.title} onChange={set('title')} maxLength={120} required /></label>
      <label className="gza-field"><span>Text</span><textarea value={form.body} onChange={set('body')} maxLength={5000} rows={8} required /></label>

      <div className="gza-field">
        <span>Photos ({photos.length}/{MAX_NEWS_IMAGES}) · the first one is the cover</span>
        <div
          className={`gza-photos${dragOver ? ' is-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
        >
          {photos.map((p, i) => (
            <div key={p.key} className="gza-photo">
              <img src={p.preview} alt="" />
              {i === 0 && <span className="gza-photo-cover">Cover</span>}
              <div className="gza-photo-tools">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left">←</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Move right">→</button>
                <button type="button" className="is-remove" onClick={() => removePhoto(p.key)} aria-label="Remove photo">×</button>
              </div>
            </div>
          ))}
          {photos.length < MAX_NEWS_IMAGES && (
            <label className="gza-photo-add">
              <input type="file" accept="image/*" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              <span>{photos.length ? 'Add more' : 'Add photos'}</span>
              <small>or drop them here</small>
            </label>
          )}
        </div>
      </div>

      <div className="gza-row gza-row-fields">
        <label className="gza-field"><span>Publish date</span><input type="datetime-local" value={form.published_at} onChange={set('published_at')} required /></label>
        <div className="gza-field gza-field-switch">
          <span>Visibility</span>
          <Switch checked={form.published} onChange={(v) => setForm((f) => ({ ...f, published: v }))} label={form.published ? 'Shown on website' : 'Draft (hidden)'} />
        </div>
      </div>
      {error && <div className="gza-error" role="alert">{error}</div>}
      <button type="submit" className="gza-btn gza-btn-primary" disabled={busy}>
        {busy ? <><span className="gza-spinner is-small" /> {progress}</> : 'Save post'}
      </button>
    </form>
  );
}
