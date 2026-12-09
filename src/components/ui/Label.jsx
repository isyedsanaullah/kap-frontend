/**
 * Semantic Status Pill Badge wrapping Core 2.0 `.label-*` utilities.
 * Variants: 'green' | 'red' | 'yellow' | 'blue' | 'gray'
 */
export function Label({ variant = 'gray', className = '', children, ...props }) {
  const variantClass =
    {
      green: 'label-green',
      red: 'label-red',
      yellow: 'label-yellow',
      blue: 'label-blue',
      gray: 'label-gray',
    }[variant] || 'label-gray';

  return (
    <span className={`label ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}

export default Label;
