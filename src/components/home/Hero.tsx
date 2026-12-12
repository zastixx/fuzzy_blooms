import { Fragment, Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Flower2,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import type { GalleryItem } from './galleryTypes';
import { useStore } from '../../lib/store';
import { BloomArt } from '../product/BloomArt';

const BloomGallery3D = lazy(() => import('./BloomGallery3D'));

function hasWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as
      | WebGL2RenderingContext
      | WebGLRenderingContext
      | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function fallbackVariant(item: GalleryItem): string {
  if (/seasonal|christmas|tree/i.test(`${item.title} ${item.kicker}`)) return 'mini-tree';
  if (/clip|accessor/i.test(`${item.title} ${item.kicker}`)) return 'clips';
  return 'bouquet';
}

export default function Hero({ items }: { items: GalleryItem[] }) {
  const { homepage } = useStore();
  const hero = homepage?.hero;
  const navigate = useNavigate();
  const [capable, setCapable] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState<GalleryItem | null>(items[0] ?? null);
  const [autoWander, setAutoWander] = useState(false);
  const [step, setStep] = useState<{ dir: -1 | 1; seq: number }>({ dir: 1, seq: 0 });

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 900px)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const webgl = hasWebgl();
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const update = () =>
      setCapable(webgl && (!memory || memory >= 4) && wide.matches && !calm.matches);

    update();
    wide.addEventListener('change', update);
    calm.addEventListener('change', update);
    return () => {
      wide.removeEventListener('change', update);
      calm.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!capable) {
      setMounted(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setMounted(true), 220);
    return () => window.clearTimeout(timer);
  }, [capable]);

  useEffect(() => {
    setActive((current) => {
      if (!items.length) return null;
      if (current && items.some((item) => item.id === current.id)) return current;
      return items[0];
    });
  }, [items]);

  const title = hero?.title ?? 'Flowers that never wilt.';
  const words = title.split(' ');
  const fallbackItems = items.slice(0, 3);
  const live = capable && mounted;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-stage-media">
        <div className="hero-stage-fallback" aria-hidden="true">
          {hero?.image_url ? (
            <img className="hero-stage-photo" src={hero.image_url} alt="" />
          ) : (
            fallbackItems.map((item, index) => (
              <div
                key={item.id}
                className={`hero-stage-fallback-art fallback-${index + 1}`}
              >
                {item.image ? (
                  <img src={item.image} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
                ) : (
                  <BloomArt seed={item.id} variant={fallbackVariant(item)} />
                )}
              </div>
            ))
          )}
        </div>

        {live && (
          <Suspense fallback={null}>
            <BloomGallery3D
              items={items}
              onSelect={(item) => navigate(item.href)}
              onActiveChange={setActive}
              stepSignal={step}
              autoWander={autoWander}
            />
          </Suspense>
        )}
      </div>

      <div className="hero-stage-shade" aria-hidden="true" />

      <div className="hero-stage-inner">
        <div className="hero-stage-top">
          {hero?.badge && (
            <span className="hero-stage-pill">
              <Sparkles size={13} /> {hero.badge}
            </span>
          )}
        </div>

        <div className="hero-stage-bottom">
          <div className="hero-stage-copy">
            <p className="hero-stage-eyebrow">
              <Flower2 size={14} />
              {hero?.eyebrow ?? 'Handmade fuzzy-wire flowers'}
            </p>
            <h1 className="hero-stage-title" id="hero-title">
              {words.map((word, index) => (
                <Fragment key={`${word}-${index}`}>
                  {index > 0 && ' '}
                  <span className="hero-word-wrap">
                    <span
                      className="hero-word"
                      style={{ animationDelay: `${0.12 + index * 0.09}s` }}
                    >
                      {word}
                    </span>
                  </span>
                </Fragment>
              ))}
            </h1>
            <p className="hero-stage-sub">
              {hero?.subtitle ?? 'Little handmade things. Big forever feelings.'}
            </p>
            <div className="hero-stage-actions">
              <Link
                className="btn btn-primary btn-lg"
                to={hero?.primary_cta_href ?? '/collections/flowers'}
              >
                {hero?.primary_cta_label ?? 'Shop Forever Flowers'}
                <ArrowRight size={17} />
              </Link>
              <Link className="hero-stage-link" to={hero?.secondary_cta_href ?? '/shop'}>
                {hero?.secondary_cta_label ?? 'Explore Gifts'}
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>

          <div className="hero-stage-side">
            {active && (
              <Link to={active.href} className="hero-stage-active">
                <span>{active.kicker}</span>
                <strong>{active.title}</strong>
                <small>{active.subtitle}</small>
              </Link>
            )}

            {live && (
              <div className="hero-stage-controls">
                <span className="hero-stage-hint">Drag or scroll to wander</span>
                <button
                  type="button"
                  className="hero-stage-arrow hero-stage-auto"
                  onClick={() => setAutoWander((value) => !value)}
                  aria-pressed={autoWander}
                  aria-label={autoWander ? 'Pause automatic studio walk' : 'Start automatic studio walk'}
                  title={autoWander ? 'Pause auto walk' : 'Auto walk'}
                >
                  {autoWander ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button
                  type="button"
                  className="hero-stage-arrow"
                  onClick={() => setStep((current) => ({ dir: -1, seq: current.seq + 1 }))}
                  aria-label="Previous featured piece"
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  className="hero-stage-arrow"
                  onClick={() => setStep((current) => ({ dir: 1, seq: current.seq + 1 }))}
                  aria-label="Next featured piece"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <p id="hero-studio-help" className="sr-only">
        {live
          ? 'The bloom studio is a decorative 3D gallery. Drag sideways, scroll horizontally, or use the previous and next buttons to browse the featured pieces. Focus this area and press the left or right arrow keys to step through the room. Every piece is also listed as a link in the featured pieces panel.'
          : 'The featured pieces are listed as links in the featured pieces panel, which appears when you tab into it.'}
      </p>

      {items.length > 0 && (
        <nav className="hero-a11y-nav" aria-label="Featured pieces in the bloom studio">
          <p>Use these links to open each featured piece directly.</p>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <Link to={item.href}>
                  {item.title} — {item.kicker}, {item.subtitle}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
}
