import { EventCategory } from '../types/campus';

interface EventArtworkProps {
  category: EventCategory;
  className?: string;
}

const PALETTES: Record<EventCategory, { bg: string; stroke: string; accent: string; soft: string }> = {
  'Computing & Tech': { bg: '#0f294a', stroke: '#356396', accent: '#6ea2d6', soft: '#173a66' },
  'Career & Industry': { bg: '#163144', stroke: '#386480', accent: '#7da5bc', soft: '#1e4259' },
  'Media & Arts': { bg: '#262b3d', stroke: '#4d5673', accent: '#9ba5c4', soft: '#333952' },
  'Debate & Policy': { bg: '#2e2428', stroke: '#5d4950', accent: '#a78c95', soft: '#3d3035' },
  'Business & Startups': { bg: '#152e36', stroke: '#356270', accent: '#72a3b0', soft: '#1e3e48' },
  'Science & Robotics': { bg: '#18322c', stroke: '#356358', accent: '#6ca396', soft: '#21423a' },
  'Sports & Wellness': { bg: '#1e2f24', stroke: '#41634c', accent: '#7ca389', soft: '#283f30' },
  'Academic Seminar': { bg: '#242d3b', stroke: '#475770', accent: '#8c9db5', soft: '#303b4d' },
  'Campus Life': { bg: '#1b2c40', stroke: '#3d5a7c', accent: '#7e9ec2', soft: '#253b54' },
};

export default function EventArtwork({ category, className = 'w-full h-36' }: EventArtworkProps) {
  const p = PALETTES[category];

  return (
    <div className={`relative overflow-hidden select-none ${className}`} style={{ backgroundColor: p.bg }}>
      <svg
        viewBox="0 0 400 180"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        {/* Subtle architectural grid motif shared across all categories */}
        <path
          d="M0 45 H400 M0 90 H400 M0 135 H400 M80 0 V180 M160 0 V180 M240 0 V180 M320 0 V180"
          stroke={p.stroke}
          strokeWidth="0.6"
          opacity="0.32"
        />

        {category === 'Computing & Tech' && (
          <g fill="none" stroke={p.accent} strokeWidth="1.2">
            <rect x="235" y="26" width="110" height="110" rx="2" stroke={p.stroke} fill={p.soft} opacity="0.65" />
            <rect x="260" y="51" width="60" height="60" stroke={p.accent} opacity="0.85" />
            <path d="M180 60 H260 M180 82 H235 M180 104 H260 M320 70 H380 M320 96 H380 M290 0 V51 M290 111 V180" opacity="0.65" />
            <circle cx="290" cy="81" r="10" fill={p.accent} opacity="0.35" />
            <circle cx="180" cy="60" r="3" fill={p.accent} />
            <circle cx="180" cy="104" r="3" fill={p.accent} />
          </g>
        )}

        {category === 'Career & Industry' && (
          <g>
            <rect x="220" y="88" width="28" height="92" fill={p.soft} stroke={p.stroke} strokeWidth="1" />
            <rect x="260" y="56" width="32" height="124" fill={p.soft} stroke={p.accent} strokeWidth="1" opacity="0.85" />
            <rect x="304" y="34" width="34" height="146" fill={p.soft} stroke={p.stroke} strokeWidth="1" />
            <rect x="350" y="72" width="28" height="108" fill={p.soft} stroke={p.stroke} strokeWidth="1" />
            <path d="M210 120 L276 74 L321 50 L368 88" fill="none" stroke={p.accent} strokeWidth="1.5" opacity="0.85" />
          </g>
        )}

        {category === 'Media & Arts' && (
          <g fill="none">
            <rect x="210" y="28" width="160" height="114" stroke={p.stroke} strokeWidth="1.2" fill={p.soft} opacity="0.6" />
            <circle cx="290" cy="85" r="38" stroke={p.accent} strokeWidth="1.2" opacity="0.85" />
            <circle cx="290" cy="85" r="22" stroke={p.stroke} strokeWidth="1" opacity="0.8" />
            <polygon points="283,74 303,85 283,96" fill={p.accent} opacity="0.65" />
            <path d="M196 42 H210 M196 62 H210 M196 108 H210 M196 128 H210 M370 42 H384 M370 62 H384 M370 108 H384 M370 128 H384" stroke={p.accent} strokeWidth="1.5" opacity="0.5" />
          </g>
        )}

        {category === 'Debate & Policy' && (
          <g fill="none">
            <line x1="290" y1="26" x2="290" y2="146" stroke={p.accent} strokeWidth="1.4" opacity="0.85" />
            <line x1="226" y1="54" x2="354" y2="54" stroke={p.accent} strokeWidth="1.4" opacity="0.85" />
            <path d="M226 54 L208 98 H244 Z" fill={p.soft} stroke={p.stroke} strokeWidth="1.1" opacity="0.85" />
            <path d="M354 54 L336 98 H372 Z" fill={p.soft} stroke={p.stroke} strokeWidth="1.1" opacity="0.85" />
            <line x1="258" y1="146" x2="322" y2="146" stroke={p.accent} strokeWidth="2" opacity="0.7" />
          </g>
        )}

        {category === 'Business & Startups' && (
          <g fill="none">
            <path d="M190 148 L248 112 L292 122 L356 44" stroke={p.accent} strokeWidth="1.8" opacity="0.9" />
            <polygon points="344,44 356,44 356,56" fill={p.accent} opacity="0.9" />
            <circle cx="248" cy="112" r="4" fill={p.accent} />
            <circle cx="292" cy="122" r="4" fill={p.accent} />
            <path d="M190 148 L248 112 L292 122 L356 44 L356 180 L190 180 Z" fill={p.soft} opacity="0.55" />
          </g>
        )}

        {category === 'Science & Robotics' && (
          <g fill="none" stroke={p.accent} strokeWidth="1.2">
            <polygon points="290,34 338,62 338,118 290,146 242,118 242,62" fill={p.soft} stroke={p.stroke} opacity="0.7" />
            <polygon points="290,56 318,72 318,108 290,124 262,108 262,72" opacity="0.8" />
            <circle cx="290" cy="90" r="12" fill={p.accent} opacity="0.35" />
            <path d="M242 62 L212 46 M338 62 L368 46 M290 146 V174" opacity="0.6" />
          </g>
        )}

        {category === 'Sports & Wellness' && (
          <g fill="none" stroke={p.accent} strokeWidth="1.2" opacity="0.8">
            <rect x="206" y="32" width="168" height="116" fill={p.soft} stroke={p.stroke} opacity="0.65" />
            <line x1="290" y1="32" x2="290" y2="148" />
            <circle cx="290" cy="90" r="24" />
            <rect x="206" y="64" width="24" height="52" stroke={p.stroke} />
            <rect x="350" y="64" width="24" height="52" stroke={p.stroke} />
          </g>
        )}

        {category === 'Academic Seminar' && (
          <g fill="none">
            <path d="M220 135 V68 C220 48 250 40 290 40 C330 40 360 48 360 68 V135" stroke={p.accent} strokeWidth="1.2" fill={p.soft} opacity="0.6" />
            <line x1="290" y1="40" x2="290" y2="140" stroke={p.accent} strokeWidth="1" opacity="0.7" />
            <path d="M236 74 H276 M236 90 H276 M236 106 H266 M304 74 H344 M304 90 H344 M304 106 H334" stroke={p.accent} strokeWidth="1.1" opacity="0.75" />
          </g>
        )}

        {category === 'Campus Life' && (
          <g fill="none">
            <circle cx="256" cy="92" r="36" stroke={p.accent} strokeWidth="1.2" fill={p.soft} opacity="0.55" />
            <circle cx="302" cy="76" r="36" stroke={p.stroke} strokeWidth="1.2" opacity="0.8" />
            <circle cx="322" cy="110" r="28" stroke={p.accent} strokeWidth="1.1" opacity="0.6" />
          </g>
        )}
      </svg>
    </div>
  );
}
