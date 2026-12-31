import { useRef, useState, type FormEvent } from 'react';
import {
  api,
  locationName,
  useApi,
  type Kind,
  type Location,
  type Post,
} from './api';
import { EmailField } from './PostDetail';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 10_000_000;

// Redrawing shrinks the upload and drops metadata such as GPS coordinates.
async function preparePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > 20_000_000) {
    bitmap.close();
    throw new Error('Photo exceeds 20 megapixels');
  }
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
      'image/jpeg',
      0.85,
    ),
  );
}

export default function PostForm({ kind }: { kind: Kind }) {
  const found = kind === 'found';
  const locations = useApi<{ items: Location[] }>('/locations');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [created, setCreated] = useState<Post>();
  const photo = useRef<HTMLInputElement>(null);
  // Retrying the same answers reuses the key so the item is not posted twice.
  const idempotencyKey = useRef('');

  function checkPhoto() {
    const file = photo.current?.files?.[0];
    setHasPhoto(Boolean(file));
    setPhotoError(
      file && !PHOTO_TYPES.includes(file.type)
        ? 'Choose a JPEG, PNG or WebP photo.'
        : file && file.size > MAX_PHOTO_BYTES
          ? 'That photo is over 10 MB. Choose a smaller one.'
          : '',
    );
  }

  function removePhoto() {
    photo.current!.value = '';
    idempotencyKey.current = '';
    checkPhoto();
    photo.current!.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (photoError) return photo.current?.focus();
    const data = new FormData(event.currentTarget);
    const file = photo.current?.files?.[0];
    data.delete('photo');
    for (const [name, value] of [...data]) {
      const text = String(value).trim();
      if (text) data.set(name, text);
      else data.delete(name);
    }
    data.set('kind', kind);
    setSending(true);
    setError('');
    try {
      if (file) {
        const blob = await preparePhoto(file).catch(() => {
          throw new Error(
            'We couldn’t read that photo. Choose another or remove it.',
          );
        });
        data.set('photo', blob, 'photo.jpg');
      }
      idempotencyKey.current ||= crypto.randomUUID();
      setCreated(
        await api<Post>('/posts', {
          method: 'POST',
          headers: { 'Idempotency-Key': idempotencyKey.current },
          body: data,
        }),
      );
    } catch (caught) {
      setError((caught as Error).message);
    }
    setSending(false);
  }

  if (created)
    return (
      <div role="status">
        <h1>Your post is live</h1>
        <p>
          {found
            ? 'Please bring the item to the Potomac Heights office now. You don’t need to wait for someone to claim it.'
            : 'Check the found items list, and ask at the Potomac Heights office if someone has turned it in.'}
        </p>
        <div className="actions">
          <a
            className="button"
            href={`#/posts/${encodeURIComponent(created.id)}`}
          >
            View your post
          </a>
          <a className="button secondary" href="#/?kind=found">
            See found items
          </a>
        </div>
      </div>
    );

  return (
    <>
      <a href="#/">Back to all items</a>
      <h1>{found ? 'Report a found item' : 'Report a lost item'}</h1>
      <p>
        Your post is public right away. Leave out names, phone numbers and other
        personal details.
      </p>
      <form
        onSubmit={submit}
        onChange={() => {
          idempotencyKey.current = '';
        }}
      >
        <fieldset disabled={sending}>
          <label>
            What {found ? 'did you find' : 'did you lose'}?
            <input
              name="itemType"
              required
              maxLength={80}
              pattern=".*\S.*"
              title="Name the item"
              placeholder="e.g. Keys"
            />
          </label>
          <label>
            Where{found ? '?' : '? (optional)'}
            <select name="locationId" required={found} defaultValue="">
              <option value="">
                {locations.data || locations.error
                  ? found
                    ? 'Choose a location'
                    : 'Not sure'
                  : 'Loading locations…'}
              </option>
              {locations.data?.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {locationName(item)}
                </option>
              ))}
            </select>
            {locations.error && (
              <small className="error" role="alert">
                Locations didn’t load. {locations.error}
              </small>
            )}
          </label>
          <label>
            When? (optional)
            <input
              name="eventDate"
              type="date"
              max={new Date().toLocaleDateString('en-CA')}
            />
          </label>
          <label>
            Description (optional)
            <textarea name="description" rows={4} maxLength={2000} />
          </label>
          <label>
            Photo (optional)
            <input
              ref={photo}
              name="photo"
              type="file"
              accept={PHOTO_TYPES.join()}
              aria-describedby="photo-help"
              aria-invalid={Boolean(photoError)}
              onChange={checkPhoto}
            />
          </label>
          <small id="photo-help">
            JPEG, PNG or WebP, up to 10 MB and 20 megapixels. Photos are resized
            before uploading.
          </small>
          {photoError && (
            <p className="error" role="alert">
              {photoError}
            </p>
          )}
          {hasPhoto && (
            <button type="button" className="secondary" onClick={removePhoto}>
              Remove photo
            </button>
          )}
          <EmailField />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button>{sending ? 'Posting…' : 'Post item'}</button>
        </fieldset>
      </form>
    </>
  );
}
