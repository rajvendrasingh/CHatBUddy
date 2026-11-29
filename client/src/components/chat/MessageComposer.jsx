import { useState, useRef, useCallback } from 'react';
import { Send, Paperclip, Smile, X, FileText, Image } from 'lucide-react';
import EmojiPickerReact from 'emoji-picker-react';
import { useTyping } from '../../hooks/useTyping.js';
import { useTheme } from '../../context/ThemeContext.jsx';

const MessageComposer = ({ conversationId, replyTo, onCancelReply, onSendMessage, disabled = false }) => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const { startTyping, stopTyping } = useTyping(conversationId);
  const { theme } = useTheme();

  const handleTextChange = (e) => {
    setText(e.target.value);
    // Auto-resize textarea
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
    startTyping();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleEmojiSelect = (emojiData) => {
    setText((prev) => prev + emojiData.emoji);
    textareaRef.current?.focus();
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files);
    if (selected.length + files.length > 5) {
      return;
    }
    setFiles((prev) => [...prev, ...selected]);
    e.target.value = '';
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSend = useCallback(async () => {
    if ((!text.trim() && files.length === 0) || sending || disabled) return;

    setSending(true);
    stopTyping();

    try {
      const formData = new FormData();
      formData.append('conversationId', conversationId);
      if (text.trim()) formData.append('content', text.trim());
      if (replyTo) formData.append('replyTo', replyTo._id);
      files.forEach((file) => formData.append('attachments', file));

      await onSendMessage(formData);

      setText('');
      setFiles([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      onCancelReply?.();
    } catch (err) {
      console.error('Send failed:', err);
    } finally {
      setSending(false);
    }
  }, [text, files, sending, disabled, conversationId, replyTo, onSendMessage, onCancelReply, stopTyping]);

  const canSend = (text.trim() || files.length > 0) && !sending && !disabled;

  return (
    <div className="border-t border-dark-border bg-dark-bg">
      {/* Reply preview */}
      {replyTo && (
        <div className="flex items-center gap-3 px-4 pt-3 pb-0">
          <div className="flex-1 bg-dark-panel rounded-lg px-3 py-2 border-l-4 border-brand-primary">
            <p className="text-xs text-brand-primary font-medium mb-0.5">
              Reply to {replyTo.sender?.displayName}
            </p>
            <p className="text-xs text-text-secondary truncate">{replyTo.content || '📎 Attachment'}</p>
          </div>
          <button onClick={onCancelReply} className="text-text-secondary hover:text-text-primary p-1">
            <X size={16} />
          </button>
        </div>
      )}

      {/* File previews */}
      {files.length > 0 && (
        <div className="flex gap-2 px-4 pt-3 pb-0 flex-wrap">
          {files.map((file, idx) => (
            <div key={idx} className="relative group">
              {file.type.startsWith('image/') ? (
                <img
                  src={URL.createObjectURL(file)}
                  className="w-16 h-16 object-cover rounded-lg"
                  alt={file.name}
                />
              ) : (
                <div className="w-16 h-16 bg-dark-panel rounded-lg flex flex-col items-center justify-center gap-1">
                  <FileText size={20} className="text-brand-primary" />
                  <p className="text-[9px] text-text-secondary truncate w-full px-1 text-center">{file.name}</p>
                </div>
              )}
              <button
                onClick={() => removeFile(idx)}
                className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={10} className="text-white" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer row */}
      <div className="flex items-end gap-2 px-4 py-3">
        {/* Emoji button */}
        <div className="relative">
          <button
            onClick={() => setEmojiOpen((p) => !p)}
            className="p-2 rounded-full text-text-secondary hover:text-brand-primary hover:bg-dark-hover transition-colors"
            disabled={disabled}
          >
            <Smile size={22} />
          </button>
          {emojiOpen && (
            <div className="absolute bottom-full mb-2 left-0 z-30">
              <div className="relative">
                <button
                  onClick={() => setEmojiOpen(false)}
                  className="absolute -top-2 -right-2 z-10 w-5 h-5 bg-dark-panel rounded-full flex items-center justify-center border border-dark-border"
                >
                  <X size={10} />
                </button>
                <EmojiPickerReact
                  onEmojiClick={handleEmojiSelect}
                  theme={theme === 'light' ? 'light' : 'dark'}
                  width={320}
                  height={380}
                  searchDisabled={false}
                  skinTonesDisabled
                  previewConfig={{ showPreview: false }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Attachment button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-full text-text-secondary hover:text-brand-primary hover:bg-dark-hover transition-colors"
          disabled={disabled}
        >
          <Paperclip size={22} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Text area */}
        <div className="flex-1 bg-dark-input rounded-2xl px-4 py-2.5 flex items-end">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Message"
            rows={1}
            disabled={disabled}
            className="w-full bg-transparent resize-none outline-none text-sm text-text-primary placeholder-text-secondary leading-6 max-h-36 overflow-y-auto"
          />
        </div>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!canSend}
          className={`p-2.5 rounded-full transition-all duration-200 ${
            canSend
              ? 'bg-brand-primary text-white hover:bg-brand-primaryDark scale-100'
              : 'bg-dark-hover text-text-secondary scale-90'
          }`}
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

export default MessageComposer;
