import { STATUS_BADGE } from '../../config/constants.js';
import { label as pretty } from '../../utils/format.js';

export default function Badge({ status, tone, children }) {
  const t = tone ?? STATUS_BADGE[status] ?? '';
  return <span className={`badge ${t}`}>{children ?? pretty(status)}</span>;
}
