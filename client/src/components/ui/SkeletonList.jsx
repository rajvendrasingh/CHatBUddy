const ConversationSkeleton = () => (
  <div className="flex items-center gap-3 px-3 py-3">
    <div className="skeleton w-11 h-11 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <div className="skeleton h-4 w-32 rounded mb-2" />
      <div className="skeleton h-3 w-48 rounded" />
    </div>
    <div className="skeleton h-3 w-10 rounded" />
  </div>
);

const MessageSkeleton = ({ isOwn = false }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
    {!isOwn && <div className="skeleton w-8 h-8 rounded-full mr-2 flex-shrink-0" />}
    <div className={`skeleton h-10 rounded-lg ${isOwn ? 'w-48' : 'w-56'}`} />
  </div>
);

export const ConversationListSkeleton = ({ count = 8 }) => (
  <div>
    {Array.from({ length: count }).map((_, i) => (
      <ConversationSkeleton key={i} />
    ))}
  </div>
);

export const MessageListSkeleton = ({ count = 10 }) => (
  <div className="flex flex-col gap-2 p-4">
    {Array.from({ length: count }).map((_, i) => (
      <MessageSkeleton key={i} isOwn={i % 3 === 0} />
    ))}
  </div>
);

export default ConversationSkeleton;
