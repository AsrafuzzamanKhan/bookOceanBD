import PropTypes from 'prop-types';

// The pre-order rules. The text comes from the server (preorderRules.js)
// so the version a customer accepts is the one stored.
const PreOrderRules = ({ rules, headingId = 'preorder-rules-title', compact = false }) => {
    if (!rules) return null;
    return (
        <section aria-labelledby={headingId}>
            <h2 id={headingId} className={`${compact ? 'text-base' : 'text-lg'} font-semibold text-gray-900 dark:text-white`}>Pre-order rules</h2>
            <ol className={`mt-3 list-decimal pl-5 space-y-2 ${compact ? 'text-sm' : 'text-[15px]'} leading-relaxed text-gray-800 dark:text-gray-200 marker:text-gray-500`}>
                {rules.en.map((rule) => <li key={rule}>{rule}</li>)}
            </ol>
        </section>
    );
};

PreOrderRules.propTypes = {
    rules: PropTypes.shape({ en: PropTypes.arrayOf(PropTypes.string), version: PropTypes.string }),
    headingId: PropTypes.string,
    compact: PropTypes.bool,
};

export default PreOrderRules;
