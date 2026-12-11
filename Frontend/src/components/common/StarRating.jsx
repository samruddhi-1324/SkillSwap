import { StarIcon } from './Icons';

export function StarRating({ value = 0, onChange, size = 16 }) {
  const interactive = typeof onChange === 'function';
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            style={{
              background: 'none',
              border: 'none',
              padding: interactive ? 2 : 0,
              cursor: interactive ? 'pointer' : 'default',
              display: 'inline-flex',
              color: filled ? '#f59e0b' : '#cbd5e1',
            }}
            aria-label={`${star} star`}
          >
            <StarIcon size={size} fill={filled ? '#f59e0b' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
