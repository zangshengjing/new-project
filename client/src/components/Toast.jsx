const typeConfig = {
  info: {
    border: 'border-l-primary-500',
    bg: 'bg-primary-500/10',
    text: 'text-primary-400',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  success: {
    border: 'border-l-success',
    bg: 'bg-success/10',
    text: 'text-success',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  error: {
    border: 'border-l-error',
    bg: 'bg-error/10',
    text: 'text-error',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
  },
  warning: {
    border: 'border-l-warning',
    bg: 'bg-warning/10',
    text: 'text-warning',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
};

export default function Toast({ message, type = 'info' }) {
  const config = typeConfig[type] || typeConfig.info;

  return (
    <div
      className={`card px-4 py-3 text-sm border-l-2 max-w-sm animate-in shadow-xl shadow-black/20 ${config.border} ${config.bg}`}
    >
      <div className="flex items-center gap-3">
        <span className={config.text}>{config.icon}</span>
        <span className="text-text-primary">{message}</span>
      </div>
    </div>
  );
}
