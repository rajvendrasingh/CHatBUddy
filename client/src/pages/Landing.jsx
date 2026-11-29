import { useNavigate } from 'react-router-dom';
import { MessageSquare, Shield, Zap, Users } from 'lucide-react';
import { motion } from 'framer-motion';

const Feature = ({ icon: Icon, title, desc }) => (
  <motion.div
    whileHover={{ y: -4 }}
    className="bg-dark-panel/50 border border-dark-border rounded-2xl p-6 backdrop-blur-sm"
  >
    <div className="w-12 h-12 bg-brand-primary/20 rounded-xl flex items-center justify-center mb-4">
      <Icon size={24} className="text-brand-primary" />
    </div>
    <h3 className="text-text-primary font-semibold mb-2">{title}</h3>
    <p className="text-text-secondary text-sm leading-relaxed">{desc}</p>
  </motion.div>
);

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-dark-bg text-text-primary">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-dark-border/50 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-brand-primary rounded-xl flex items-center justify-center">
            <MessageSquare size={18} className="text-white" />
          </div>
          <span className="text-xl font-bold text-text-primary">ChatBuddy</span>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate('/login')} className="btn-ghost text-sm px-4 py-2">
            Sign In
          </button>
          <button onClick={() => navigate('/register')} className="btn-primary text-sm px-4 py-2">
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center px-6 pt-20 pb-16 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/30 rounded-full px-4 py-1.5 mb-6">
            <Zap size={14} className="text-brand-primary" />
            <span className="text-brand-primary text-sm font-medium">Real-time messaging platform</span>
          </div>
          <h1 className="text-5xl font-bold text-text-primary mb-6 leading-tight">
            Connect Instantly with
            <span className="text-brand-primary"> ChatBuddy</span>
          </h1>
          <p className="text-text-secondary text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            A premium messaging platform built for teams and individuals. Send messages, share files, and collaborate in real time.
          </p>
          <div className="flex gap-4 justify-center">
            <button onClick={() => navigate('/register')} className="btn-primary px-8 py-3 text-base">
              Start Chatting Free
            </button>
            <button onClick={() => navigate('/login')} className="btn-secondary px-8 py-3 text-base">
              Sign In
            </button>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 pb-20 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Feature icon={Zap} title="Real-time" desc="Instant message delivery powered by Socket.IO" />
          <Feature icon={Shield} title="Secure" desc="JWT authentication, bcrypt passwords, HTTP-only cookies" />
          <Feature icon={Users} title="Groups" desc="Create groups, manage members, multiple admins" />
          <Feature icon={MessageSquare} title="Rich Chat" desc="Reactions, replies, file sharing, and more" />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-dark-border py-6 text-center">
        <p className="text-text-secondary text-sm">© 2026 ChatBuddy. Built with MERN + Socket.IO</p>
      </footer>
    </div>
  );
};

export default Landing;
