import { useNavigate } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="w-20 h-20 bg-brand-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <MessageSquare size={36} className="text-brand-primary" />
        </div>
        <h1 className="text-6xl font-bold text-text-primary mb-2">404</h1>
        <h2 className="text-xl text-text-secondary mb-6">Page not found</h2>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate(-1)} className="btn-secondary">Go Back</button>
          <button onClick={() => navigate('/chat')} className="btn-primary">Go to Chat</button>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
