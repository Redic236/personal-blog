import Image from 'next/image';

interface AvatarProps {
  username: string;
  avatar: string | null;
  size?: number;
  className?: string;
}

const PALETTE = [
  '#db2777', '#0d9488', '#f59e0b', '#6366f1',
  '#059669', '#dc2626', '#7c3aed', '#0891b2',
];

function hashIndex(value: string, modulo: number): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % modulo;
}

export function Avatar({ username, avatar, size = 32, className }: AvatarProps) {
  const sizeStyle = { width: size, height: size, fontSize: Math.round(size * 0.44) };
  const classes = ['avatar', className].filter(Boolean).join(' ');

  if (avatar) {
    return (
      <Image
        className={classes}
        style={sizeStyle}
        src={avatar}
        alt={username}
        width={size}
        height={size}
        loading="lazy"
        unoptimized={avatar.startsWith('/uploads/') || avatar.startsWith('data:')}
      />
    );
  }

  const initial = (username ?? '?').trim().charAt(0).toUpperCase() || '?';
  const bg = PALETTE[hashIndex(username ?? '', PALETTE.length)];

  return (
    <span
      className={`${classes} avatar-placeholder`}
      style={{ ...sizeStyle, background: bg }}
      aria-label={username}
    >
      {initial}
    </span>
  );
}
