export default function Button({ variant = 'primary', size, icon: Icon, children, className = '', ...rest }) {
  const cls = ['btn', variant === 'ghost' && 'btn-ghost', variant === 'danger' && 'btn-danger', size === 'sm' && 'btn-sm', className].filter(Boolean).join(' ');
  return (
    <button type="button" className={cls} {...rest}>
      {Icon && <Icon />}
      {children}
    </button>
  );
}
