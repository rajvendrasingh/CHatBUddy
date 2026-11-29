import { useEffect } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar.jsx';
import ChatPanel from '../components/layout/ChatPanel.jsx';
import RightPanel from '../components/layout/RightPanel.jsx';
import { useChat } from '../context/ChatContext.jsx';

const ChatDashboard = () => {
  const { rightPanelOpen } = useChat();
  const { id } = useParams();

  return (
    <div className="flex h-screen overflow-hidden bg-dark-bg">
      {/* Left sidebar + conversation list */}
      <Sidebar />

      {/* Center: chat */}
      <div className="flex-1 flex min-w-0">
        <ChatPanel />
      </div>

      {/* Right: info panel */}
      {rightPanelOpen && <RightPanel />}
    </div>
  );
};

export default ChatDashboard;
