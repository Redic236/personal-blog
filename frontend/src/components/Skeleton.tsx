import type { CSSProperties } from 'react';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({
  width = '100%',
  height = 16,
  radius = 6,
  className,
  style,
}: SkeletonProps) {
  const finalStyle: CSSProperties = {
    width,
    height,
    borderRadius: radius,
    ...style,
  };
  const classes = ['skeleton', className].filter(Boolean).join(' ');
  return <span className={classes} style={finalStyle} aria-hidden="true" />;
}

export function SkeletonPostList({ count = 3 }: { count?: number }) {
  return (
    <ul className="post-list">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i}>
          <div className="post-card">
            <Skeleton width={140} height={100} radius={8} style={{ flexShrink: 0 }} />
            <div className="post-card-body" style={{ gap: 10 }}>
              <Skeleton height={20} width="70%" />
              <Skeleton height={14} width="45%" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
