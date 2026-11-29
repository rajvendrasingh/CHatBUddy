import { getInitials } from '../../utils/formatters.js';

const COLORS = [
  'bg-purple-600', 'bg-blue-600', 'bg-green-600', 'bg-orange-500',
  'bg-pink-600', 'bg-indigo-600', 'bg-teal-600', 'bg-red-600',
];

const getColor = (name = '') => {
  const idx = name.charCodeAt(0) % COLORS.length;
  return COLORS[idx];
};

const Avatar = ({ src, name, size = 'md', online = false, className = '' }) => {
  const sizes = {
    xs: 'w-8 h-8 text-xs',
    sm: 'w-9 h-9 text-sm',
    md: 'w-11 h-11 text-base',
    lg: 'w-14 h-14 text-xl',
    xl: 'w-20 h-20 text-2xl',
    '2xl': 'w-28 h-28 text-3xl',
  };

  const dotSizes = {
    xs: 'w-2 h-2 border',
    sm: 'w-2.5 h-2.5 border',
    md: 'w-3 h-3 border-2',
    lg: 'w-3.5 h-3.5 border-2',
    xl: 'w-4 h-4 border-2',
    '2xl': 'w-5 h-5 border-2',
  };

  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          className={`${sizes[size]} rounded-full object-cover`}
        />
      ) : (
        <div className={`${sizes[size]} ${getColor(name)} rounded-full flex items-center justify-center font-semibold text-white select-none`}>
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          className={`absolute bottom-0 right-0 ${dotSizes[size]} rounded-full bg-brand-primary border-dark-sidebar`}
        />
      )}
    </div>
  );
};

export default Avatar;
