const Spinner = ({ size = 'md', color = 'brand' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10', xl: 'w-16 h-16' };
  const colors = {
    brand: 'border-brand-primary',
    white: 'border-white',
    gray: 'border-text-secondary',
  };

  return (
    <div
      className={`${sizes[size]} rounded-full border-2 border-transparent ${colors[color]} border-t-current animate-spin`}
    />
  );
};

export default Spinner;
