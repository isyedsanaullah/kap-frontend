/**
 * Inline or Section Circular Spinner
 */
export function Spinner({ size = 'md', className = '' }) {
  const sizes =
    {
      xs: 'size-4 border-2',
      sm: 'size-5 border-2',
      md: 'size-8 border-[3px]',
      lg: 'size-12 border-4',
    }[size] || 'size-8 border-[3px]';

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-[var(--accent,var(--primary-01))] border-t-transparent animate-spin ${sizes} ${className}`.trim()}
    />
  );
}

export default Spinner;
