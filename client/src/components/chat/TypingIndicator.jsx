import { motion, AnimatePresence } from 'framer-motion';

const TypingIndicator = ({ typingUsers }) => {
  if (!typingUsers || typingUsers.length === 0) return null;

  const names = typingUsers.map((u) => u.user?.displayName?.split(' ')[0] || 'Someone');
  const label =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing`
      : 'Several people are typing';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        className="flex items-center gap-2 px-4 pb-2"
      >
        <div className="chat-bubble-in px-3 py-2 flex items-center gap-2">
          <div className="flex gap-1">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
          <span className="text-xs text-text-secondary">{label}</span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TypingIndicator;
