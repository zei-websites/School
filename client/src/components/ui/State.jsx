export const Loading = ({ text = 'Loading...' }) => (
  <div className="state"><div className="spinner" /><span>{text}</span></div>
);
export const Empty = ({ text = 'Nothing to show yet.' }) => <div className="state">{text}</div>;
export const ErrorBox = ({ message, onRetry }) => (
  <div className="alert error row-between">
    <span>{message}</span>
    {onRetry && <button type="button" className="link-btn" onClick={onRetry}>Try again</button>}
  </div>
);
// Convenience: renders loading / error / children
export const Async = ({ loading, error, reload, children }) =>
  loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : children;
