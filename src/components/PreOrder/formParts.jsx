import PropTypes from 'prop-types';

// Same look as the checkout form.
export const card = 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl';
export const labelClass = 'block text-sm font-medium text-gray-800 dark:text-gray-200 mb-1.5';
export const hintClass = 'mt-1.5 text-sm text-gray-600 dark:text-gray-400';
export const inputClass = (hasError) => `input input-bordered w-full text-base ${hasError ? 'input-error' : ''}`;
export const textareaClass = (hasError) => `textarea textarea-bordered w-full text-base leading-normal ${hasError ? 'textarea-error' : ''}`;
export const primaryBtn = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
export const secondaryBtn = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold hover:border-gray-900 dark:hover:border-gray-300 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

export const Required = () => (
    <span className="text-red-700 dark:text-red-400" aria-hidden="true"> *</span>
);

export const FieldError = ({ id, message }) =>
    message ? (
        <p id={id} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-400">{message}</p>
    ) : null;
FieldError.propTypes = { id: PropTypes.string, message: PropTypes.string };

export const ErrorBox = ({ children }) => (
    <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
        {children}
    </div>
);
ErrorBox.propTypes = { children: PropTypes.node };

// Server validation errors ({ errors: { field: message } }) go onto the
// matching fields; anything else is shown as one message.
export const applyServerErrors = (err, setError) => {
    const fields = err?.response?.data?.errors;
    if (fields && typeof fields === 'object') {
        Object.entries(fields).forEach(([name, message], i) => setError(name, { type: 'server', message }, { shouldFocus: i === 0 }));
    }
    if (!err?.response) return "We couldn't reach the server. Check your connection and try again. Your details are still here.";
    if (err.response.data?.message) return err.response.data.message;
    // no message from our server: the service is missing (404) or failed (5xx)
    if (err.response.status === 404) return "Pre-orders aren't available right now. Please try again later, or message us on Facebook. Your details are still here.";
    if (err.response.status >= 500) return 'Our server had a problem. Please try again in a few minutes. Your details are still here.';
    return 'Something went wrong. Please try again. Your details are still here.';
};
