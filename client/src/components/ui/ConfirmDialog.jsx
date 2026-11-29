import Modal from './Modal.jsx';

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', variant = 'danger', loading = false }) => {
  const btnColors = {
    danger: 'bg-red-600 hover:bg-red-700',
    primary: 'bg-brand-primary hover:bg-brand-primaryDark',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-text-secondary mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="btn-secondary" disabled={loading}>Cancel</button>
        <button
          onClick={onConfirm}
          className={`${btnColors[variant]} text-white font-medium py-2.5 px-5 rounded-lg transition-colors disabled:opacity-50`}
          disabled={loading}
        >
          {loading ? 'Please wait...' : confirmText}
        </button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
