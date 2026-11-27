import styles from './brand-wordmark.module.css';

/** Text-based brand identity; sizing and navigation belong to the surrounding layout. */
export function BrandWordmark() {
  return (
    <span className={styles.wordmark}>
      Shop<span>Nest</span>
    </span>
  );
}
