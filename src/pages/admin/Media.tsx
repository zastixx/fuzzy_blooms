import { useEffect, useRef, useState } from 'react';
import { Copy, Images, ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { MAX_UPLOAD_BYTES, uploadMediaFile } from '../../lib/media';
import { hasCloudinary, isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../lib/toast';
import type { MediaAsset } from '../../lib/types';
import { formatDate } from '../../lib/utils';
import { AdminPageHeader } from '../../components/admin/MediaPicker';
import { Button, EmptyState, Input, Modal, Skeleton } from '../../components/ui';

export default function AdminMedia() {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    try {
      setAssets(await api.listMedia());
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load media.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const list = Array.from(files);
      for (const file of list) {
        await uploadMediaFile(file, file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
      }
      await load();
      toast(`${list.length} image${list.length === 1 ? '' : 's'} uploaded`);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const updateAlt = async (asset: MediaAsset, alt: string) => {
    setAssets((current) => current.map((item) => (item.id === asset.id ? { ...item, alt_text: alt } : item)));
  };

  const persistAlt = async (asset: MediaAsset) => {
    try {
      await api.updateMedia(asset.id, { alt_text: asset.alt_text });
      toast('Alt text saved');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save alt text.', 'error');
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteMedia(deleteTarget.id);
      await load();
      toast('Image deleted');
      setDeleteTarget(null);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete the image.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Image URL copied');
    } catch {
      toast('Could not copy the URL.', 'error');
    }
  };

  const storageLabel = hasCloudinary
    ? 'Cloudinary'
    : isSupabaseConfigured
      ? 'Supabase Storage'
      : 'browser local storage';

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Media"
        description={`Upload and organise the images used across products and pages. Storage: ${storageLabel}.`}
        actions={
          <>
            <Button size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Upload images
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => void upload(event.target.files)}
            />
          </>
        }
      />

      <div className="admin-inline-note">
        <ImagePlus size={17} />
        <p>
          Images are resized to a maximum of 1800px and compressed before upload. Files up to{' '}
          {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB are accepted. Always add descriptive alt text.
        </p>
      </div>

      {loading ? (
        <div className="media-admin-grid">
          {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="media-admin-skeleton" />)}
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={<Images size={26} />}
          title="No media yet"
          description="Upload product photos, collection banners or homepage imagery. Everything you add here can be reused anywhere."
          action={
            <Button loading={uploading} onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Upload images
            </Button>
          }
        />
      ) : (
        <div className="media-admin-grid">
          {assets.map((asset) => (
            <article key={asset.id} className="media-admin-card">
              <div className="media-admin-image">
                <img src={asset.url} alt={asset.alt_text || 'Media asset'} loading="lazy" />
              </div>
              <div className="media-admin-body">
                <Input
                  value={asset.alt_text}
                  onChange={(event) => void updateAlt(asset, event.target.value)}
                  onBlur={() => void persistAlt(asset)}
                  placeholder="Describe this image"
                  aria-label="Alt text"
                />
                <div className="media-admin-meta">
                  <span>{formatDate(asset.created_at)}</span>
                  <div className="admin-row-actions">
                    <button type="button" className="icon-btn" onClick={() => void copy(asset.url)} aria-label="Copy image URL" title="Copy URL">
                      <Copy size={14} />
                    </button>
                    <button type="button" className="icon-btn icon-btn-danger" onClick={() => setDeleteTarget(asset)} aria-label="Delete image" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {uploading && (
        <div className="upload-toast" role="status">
          <LoaderCircle size={16} className="spin" /> Uploading and compressing…
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this image?"
        description="Images still used on products or pages cannot be deleted. Remove them from those places first."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={() => void remove()}>
              <Trash2 size={15} /> Delete image
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="confirm-product">
            <span className="admin-product-thumb">
              <img src={deleteTarget.url} alt="" />
            </span>
            <div>
              <strong>{deleteTarget.alt_text || 'Untitled image'}</strong>
              <p className="mono">{deleteTarget.id}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
