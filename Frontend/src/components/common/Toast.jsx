import { CheckCircleIcon, AlertCircleIcon, InfoIcon, XIcon } from './Icons';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircleIcon
            : toast.type === 'error'
              ? AlertCircleIcon
              : InfoIcon;
        return (
          <div key={toast.id} className={`toast ${toast.type || 'info'}`}>
            <Icon size={18} />
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                padding: 2,
                display: 'inline-flex',
              }}
              aria-label="Dismiss notification"
            >
              <XIcon size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
