import { useId, useMemo } from 'react';

type ArtVariant = 'bouquet' | 'single' | 'clips' | 'phone' | 'photo-tree' | 'mini-tree';

const PALETTES = [
  { bg: '#FBE4E9', petal: '#F2A6BC', petal2: '#F8C9D4', center: '#F4D58D', leaf: '#B9D3B4', stem: '#8FAE8B' },
  { bg: '#E7F2F8', petal: '#A9CFE4', petal2: '#CDE8F3', center: '#F3DFA2', leaf: '#B7CCB2', stem: '#8AA48C' },
  { bg: '#F8EEDF', petal: '#F3C9A8', petal2: '#FBE0C9', center: '#E8B86D', leaf: '#C4CFA8', stem: '#9CAA7F' },
  { bg: '#F1E8F4', petal: '#CBB2DD', petal2: '#E4D2EF', center: '#F6D9A0', leaf: '#B8C7AE', stem: '#94A489' },
  { bg: '#FBE9E3', petal: '#EE9B87', petal2: '#F9C8BA', center: '#F4D18A', leaf: '#B5CBAF', stem: '#87A17F' },
];

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function variantFor(seed: string, category?: string, explicit?: string): ArtVariant {
  if (explicit && ['bouquet', 'single', 'clips', 'phone', 'photo-tree', 'mini-tree'].includes(explicit)) {
    return explicit as ArtVariant;
  }
  const s = seed.toLowerCase();
  if (s.includes('clip')) return 'clips';
  if (s.includes('phone') || category === 'accessories') return category === 'accessories' && s.includes('clip') ? 'clips' : 'phone';
  if (s.includes('photo') && s.includes('tree')) return 'photo-tree';
  if (s.includes('tree') || category === 'seasonal-gifts') return 'mini-tree';
  if (s.includes('single')) return 'single';
  if (category === 'flowers') return 'bouquet';
  return 'bouquet';
}

function Flower({
  x,
  y,
  scale = 1,
  palette,
  rotate = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  palette: (typeof PALETTES)[number];
  rotate?: number;
}) {
  const petals = [0, 60, 120, 180, 240, 300];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {petals.map((angle) => (
        <ellipse
          key={angle}
          cx={0}
          cy={-24}
          rx={17}
          ry={24}
          fill={palette.petal}
          transform={`rotate(${angle})`}
          opacity={0.94}
        />
      ))}
      {petals.map((angle) => (
        <ellipse
          key={`inner-${angle}`}
          cx={0}
          cy={-17}
          rx={9}
          ry={13}
          fill={palette.petal2}
          transform={`rotate(${angle + 30})`}
          opacity={0.8}
        />
      ))}
      <circle r={13} fill={palette.center} />
      <circle r={13} fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.55} strokeDasharray="2 3" />
      <circle r={4.5} fill="#fff" opacity={0.5} />
    </g>
  );
}

export function BloomArt({
  seed,
  category,
  variant,
  className = '',
  decorative = true,
}: {
  seed: string;
  category?: string;
  variant?: string;
  className?: string;
  decorative?: boolean;
}) {
  const uid = useId().replace(/[:]/g, '');
  const h = hash(seed);
  const palette = PALETTES[h % PALETTES.length];
  const kind = useMemo(() => variantFor(seed, category, variant), [seed, category, variant]);
  const bgId = `bg-${uid}`;
  const fuzzyId = `fuzzy-${uid}`;
  const softId = `soft-${uid}`;

  return (
    <svg
      viewBox="0 0 400 460"
      className={`bloom-art ${className}`}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `Hand-drawn fuzzy bloom illustration for ${seed}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="55%" stopColor={palette.bg} />
          <stop offset="100%" stopColor={palette.bg} />
        </linearGradient>
        <filter id={softId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id={fuzzyId} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={h % 9} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      <rect width="400" height="460" fill={`url(#${bgId})`} />
      <circle cx="332" cy="84" r="58" fill="#fff" opacity="0.34" filter={`url(#${softId})`} />
      <circle cx="64" cy="386" r="72" fill="#fff" opacity="0.28" filter={`url(#${softId})`} />
      <path
        d="M-10 352C64 316 112 348 174 332s118-60 236-24v162H-10Z"
        fill="#fff"
        opacity="0.2"
      />

      {kind === 'bouquet' && (
        <g filter={`url(#${fuzzyId})`}>
          <path d="M206 386C199 322 172 272 146 226" stroke={palette.stem} strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M206 386C208 312 216 254 222 198" stroke={palette.stem} strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M206 386C224 326 258 274 288 238" stroke={palette.stem} strokeWidth="9" fill="none" strokeLinecap="round" />
          <ellipse cx="170" cy="316" rx="25" ry="12" fill={palette.leaf} transform="rotate(-32 170 316)" />
          <ellipse cx="240" cy="298" rx="26" ry="12" fill={palette.leaf} transform="rotate(28 240 298)" />
          <ellipse cx="244" cy="348" rx="23" ry="11" fill={palette.leaf} transform="rotate(-20 244 348)" />
          <Flower x={142} y={206} scale={1.14} palette={palette} rotate={-8} />
          <Flower x={224} y={170} scale={1.32} palette={palette} rotate={16} />
          <Flower x={292} y={218} scale={0.98} palette={palette} rotate={-20} />
          <path d="M182 392h52l-9 34a16 16 0 0 1-16 13h-2a16 16 0 0 1-16-13Z" fill="#F3D7CB" opacity="0.9" />
          <path d="M196 380c0 10 2 20 6 26M214 380c0 10-2 20-6 26" stroke="#D9A9A0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}

      {kind === 'single' && (
        <g filter={`url(#${fuzzyId})`}>
          <path d="M202 414C197 330 205 250 206 168" stroke={palette.stem} strokeWidth="10" fill="none" strokeLinecap="round" />
          <ellipse cx="170" cy="330" rx="29" ry="12" fill={palette.leaf} transform="rotate(-36 170 330)" />
          <ellipse cx="238" cy="282" rx="28" ry="12" fill={palette.leaf} transform="rotate(34 238 282)" />
          <Flower x={206} y={150} scale={1.75} palette={palette} rotate={-6} />
          <circle cx="278" cy="112" r="4" fill={palette.petal} />
          <circle cx="132" cy="180" r="5" fill={palette.petal2} />
          <circle cx="150" cy="96" r="3.5" fill={palette.center} />
        </g>
      )}

      {kind === 'clips' && (
        <g filter={`url(#${fuzzyId})`}>
          <rect x="74" y="250" width="236" height="28" rx="14" fill="#EAD9D0" opacity="0.9" />
          <rect x="104" y="234" width="190" height="18" rx="9" fill="#F7ECE6" />
          <path d="M120 292c42-38 86-42 128-10" stroke="#D9C2B6" strokeWidth="5" fill="none" strokeLinecap="round" />
          <Flower x={144} y={238} scale={1.02} palette={palette} rotate={-14} />
          <Flower x={274} y={244} scale={0.88} palette={palette} rotate={12} />
          <ellipse cx="210" cy="268" rx="20" ry="9" fill={palette.leaf} transform="rotate(-12 210 268)" />
          <circle cx="350" cy="118" r="3.4" fill={palette.center} />
          <circle cx="64" cy="168" r="4.4" fill={palette.petal} />
        </g>
      )}

      {kind === 'phone' && (
        <g filter={`url(#${fuzzyId})`}>
          <rect x="122" y="86" width="170" height="300" rx="34" fill="#5C5359" opacity="0.16" transform="translate(6 8)" />
          <rect x="114" y="78" width="170" height="300" rx="34" fill="#FDF9F6" stroke="#E7D8D2" strokeWidth="3" />
          <rect x="134" y="104" width="130" height="228" rx="20" fill={palette.bg} />
          <circle cx="168" cy="126" r="6" fill="#E4D3CC" />
          <path d="M167 300C175 264 197 240 226 220" stroke={palette.stem} strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="206" cy="252" rx="18" ry="8" fill={palette.leaf} transform="rotate(-28 206 252)" />
          <Flower x={226} y={208} scale={0.92} palette={palette} rotate={8} />
          <Flower x={164} y={246} scale={0.66} palette={palette} rotate={-18} />
          <circle cx="196" cy="340" r="11" fill="#EADFD9" />
        </g>
      )}

      {kind === 'photo-tree' && (
        <g filter={`url(#${fuzzyId})`}>
          <path d="M200 82 322 332H78Z" fill={palette.leaf} opacity="0.84" />
          <path d="M200 114 294 312H106Z" fill={palette.leaf} opacity="0.55" />
          <rect x="150" y="174" width="48" height="58" rx="5" fill="#FFFDF9" transform="rotate(-6 150 174)" />
          <rect x="156" y="181" width="36" height="44" rx="2" fill={palette.petal2} transform="rotate(-6 156 181)" />
          <rect x="208" y="214" width="48" height="58" rx="5" fill="#FFFDF9" transform="rotate(7 208 214)" />
          <rect x="214" y="221" width="36" height="44" rx="2" fill={palette.petal} transform="rotate(7 214 221)" />
          <circle cx="178" cy="246" r="8" fill={palette.center} />
          <circle cx="226" cy="132" r="7" fill={palette.center} />
          <circle cx="130" cy="300" r="5" fill={palette.petal} />
          <circle cx="278" cy="294" r="6" fill={palette.petal2} />
          <rect x="186" y="330" width="28" height="28" rx="6" fill="#C9A88F" />
          <path d="M200 82V54" stroke={palette.center} strokeWidth="4" strokeLinecap="round" />
          <path d="m200 54 24 10-24 10Z" fill={palette.petal} />
          <ellipse cx="200" cy="372" rx="82" ry="12" fill="#D9CBBE" opacity="0.35" />
        </g>
      )}

      {kind === 'mini-tree' && (
        <g filter={`url(#${fuzzyId})`}>
          <ellipse cx="200" cy="380" rx="76" ry="12" fill="#D9CBBE" opacity="0.35" />
          <path d="M200 74 300 338H100Z" fill={palette.leaf} opacity="0.9" />
          <path d="M200 132 272 314H128Z" fill={palette.leaf} opacity="0.6" />
          <path d="M178 338h44v22h-44Z" fill="#C9A88F" />
          <circle cx="200" cy="120" r="10" fill={palette.center} />
          <circle cx="160" cy="220" r="7" fill={palette.petal} />
          <circle cx="246" cy="254" r="8" fill={palette.petal2} />
          <circle cx="196" cy="280" r="6" fill={palette.center} />
          <circle cx="238" cy="188" r="5" fill="#FFF" opacity="0.9" />
          <circle cx="146" cy="300" r="5" fill="#FFF" opacity="0.8" />
          <path d="M200 74V46" stroke={palette.center} strokeWidth="4" strokeLinecap="round" />
          <path d="m200 46 12 9-12 9Z" fill={palette.petal} />
        </g>
      )}

      <g opacity="0.5">
        <circle cx="52" cy="70" r="2.6" fill={palette.petal} />
        <circle cx="354" cy="330" r="3.2" fill={palette.petal2} />
        <circle cx="322" cy="406" r="2.2" fill={palette.center} />
        <circle cx="80" cy="230" r="2.2" fill={palette.center} />
      </g>
    </svg>
  );
}
