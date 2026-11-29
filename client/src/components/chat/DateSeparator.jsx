import { formatDateSeparator } from '../../utils/formatters.js';

const DateSeparator = ({ date }) => (
  <div className="flex items-center justify-center my-4">
    <div className="bg-dark-panel text-text-secondary text-xs px-4 py-1 rounded-full border border-dark-border">
      {formatDateSeparator(date)}
    </div>
  </div>
);

export default DateSeparator;
