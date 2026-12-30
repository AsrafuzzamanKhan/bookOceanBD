import PropTypes from 'prop-types';
import { FiCheck, FiX } from 'react-icons/fi';
import { statusLabel, formatDate } from '../../utils/preorder';

const STEPS = ['requested', 'quoted', 'accepted', 'confirmed', 'ordered', 'arrived', 'out_for_delivery', 'delivered'];
const STOPPED = ['not_available', 'declined', 'expired', 'cancelled'];

// Steps of a pre-order with the date each one happened. A stopped pre-order
// (cancelled, declined...) shows the steps it reached, then the stop.
const PreOrderTimeline = ({ status, timeline }) => {
    const events = timeline.filter((t) => !t.note?.startsWith('Delayed:'));
    const dateOf = (s) => [...events].reverse().find((t) => t.status === s)?.at;
    const stopped = STOPPED.includes(status);
    const reached = stopped
        ? Math.max(...events.map((t) => STEPS.indexOf(t.status)).filter((i) => i >= 0), 0)
        : STEPS.indexOf(status);
    const steps = stopped ? STEPS.slice(0, reached + 1) : STEPS;
    const stopEvent = stopped ? [...events].reverse().find((t) => t.status === status) : null;

    return (
        <ol className="flex flex-col">
            {steps.map((s, i) => {
                const done = i < reached || (i === reached && (stopped || s === 'delivered'));
                const current = !stopped && i === reached && s !== 'delivered';
                const last = i === steps.length - 1 && !stopped;
                return (
                    <li key={s} className="relative flex gap-3 pb-5 last:pb-0" aria-current={current ? 'step' : undefined}>
                        {!last && <span className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${i < reached ? 'bg-green-600 dark:bg-green-500' : 'bg-gray-200 dark:bg-gray-700'}`} aria-hidden="true" />}
                        <span className={`relative z-10 shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${done
                            ? 'bg-green-600 text-white dark:bg-green-500'
                            : current ? 'bg-blue-600 ring-4 ring-blue-100 dark:ring-blue-900/60' : 'bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600'}`} aria-hidden="true">
                            {done && <FiCheck size={14} />}
                            {current && <span className="w-2 h-2 rounded-full bg-white" />}
                        </span>
                        <div className="min-w-0 -mt-0.5">
                            <p className={`text-sm ${current ? 'font-bold text-gray-900 dark:text-white' : done ? 'font-medium text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                                {statusLabel(s)}
                                <span className="sr-only">{done ? ' (done)' : current ? ' (current step)' : ' (not yet)'}</span>
                            </p>
                            {dateOf(s) && (i <= reached) && <p className="text-xs text-gray-600 dark:text-gray-400">{formatDate(dateOf(s))}</p>}
                        </div>
                    </li>
                );
            })}
            {stopped && (
                <li className="relative flex gap-3">
                    <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center bg-red-600 text-white" aria-hidden="true"><FiX size={14} /></span>
                    <div className="min-w-0 -mt-0.5">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{statusLabel(status)}</p>
                        {stopEvent?.at && <p className="text-xs text-gray-600 dark:text-gray-400">{formatDate(stopEvent.at)}</p>}
                        {stopEvent?.note && stopEvent.note !== statusLabel(status) && <p className="mt-1 text-sm text-gray-700 dark:text-gray-300 break-words">{stopEvent.note}</p>}
                    </div>
                </li>
            )}
        </ol>
    );
};

PreOrderTimeline.propTypes = {
    status: PropTypes.string.isRequired,
    timeline: PropTypes.arrayOf(PropTypes.shape({ status: PropTypes.string, at: PropTypes.string, note: PropTypes.string })).isRequired,
};

export default PreOrderTimeline;
