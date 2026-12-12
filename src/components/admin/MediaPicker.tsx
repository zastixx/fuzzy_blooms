import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Images, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { uploadMediaFile } from '../../lib/media';
import { useToast } from '../../lib/toast';
import type { MediaAsset } from '../../lib/types';
import { Button, Input, Modal } from '../ui';

export function MediaLibrary({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}) {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setAssets(await api.listMedia());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load media.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadMediaFile(file, file.name.replace(/\.[^.]+$/, ''));
      onSelect(asset.url);
      toast('Image uploaded');
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed.', 'error');
      setUploading(false);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Media library"
      description="Choose an uploaded image or add a new one. Images are compressed on upload."
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={() => fileRef.current?.click()} loading={uploading}>
            <Upload size={16} /> Upload image
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => void upload(event.target.files?.[0])}
          />
        </>
      }
    >
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? (
        <div className="media-loading"><LoaderCircle className="spin" size={20} /> Loading media…</div>
      ) : assets.length === 0 ? (
        <div className="media-empty">
          <Images size={26} />
          <h3>No images yet</h3>
          <p>Upload product photos or page imagery to reuse them anywhere on the site.</p>
          <Button onClick={() => fileRef.current?.click()} loading={uploading}>
            <ImagePlus size={16} /> Upload the first image
          </Button>
        </div>
      ) : (
        <div className="media-picker-grid">
          {assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              className="media-picker-item"
              onClick={() => {
                onSelect(asset.url);
                onClose();
              }}
            >
              <img src={asset.url} alt={asset.alt_text || 'Media asset'} loading="lazy" />
              <span>{asset.alt_text || 'Untitled image'}</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function ImageField({
  value,
  onChange,
  label = 'Image',
  hint,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  hint?: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [urlValue, setUrlValue] = useState(value ?? '');
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    setUrlValue(value ?? '');
  }, [value]);

  const applyUrl = () => {
    const next = urlValue.trim();
    if (next && !/^https?:\/\//i.test(next) && !next.startsWith('data:')) {
      setUrlError('Enter a full https:// image URL.');
      return;
    }
    setUrlError('');
    onChange(next || null);
  };

  return (
    <div className="image-field">
      <div className="image-field-preview">
        {value ? (
          <img src={value} alt="Selected" />
        ) : (
          <span className="image-field-placeholder"><Images size={22} /> No image selected</span>
        )}
        {value && (
          <button
            type="button"
            className="image-field-remove"
            onClick={() => onChange(null)}
            aria-label="Remove image"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      <div className="image-field-controls">
        <span className="field-label">{label}</span>
        <div className="image-field-buttons">
          <Button type="button" variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
            <Images size={15} /> Library / upload
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
              Remove
            </Button>
          )}
        </div>
        <div className="image-field-url">
          <Input
            value={urlValue}
            onChange={(event) => setUrlValue(event.target.value)}
            onBlur={applyUrl}
            placeholder="…or paste an image URL"
            aria-label={`${label} URL`}
          />
        </div>
        {urlError && <p className="field-error">{urlError}</p>}
        {hint && <p className="field-hint">{hint}</p>}
      </div>

      <MediaLibrary open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={onChange} />
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="admin-page-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </header>
  );
}

