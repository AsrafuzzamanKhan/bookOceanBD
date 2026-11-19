import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';

// The site's one button. Use it instead of styling <button>/<Link> by hand
// so every action looks and behaves the same.
//
//   <Button>Save</Button>                              primary, md
//   <Button variant="secondary" size="sm">Cancel</Button>
//   <Button to="/checkout" fullWidth>Checkout</Button> renders a <Link>
//   <Button href="https://m.me/..." >Message us</Button> renders an <a>
//   <Button loading>Saving</Button>                    spinner + disabled
//
// Variants: primary (filled brand blue), secondary (outlined), ghost
// (text only), danger (filled red), accent (amber - Amazon pre-order). Sizes: sm, md, lg.

const VARIANTS = {
    primary: 'bg-brand hover:bg-brand-hover text-white shadow-sm',
    secondary: 'border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700',
    ghost: 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
    // Amazon pre-order actions only
    accent: 'bg-amber-400 hover:bg-amber-500 text-gray-900 shadow-sm',
};

const SIZES = {
    sm: 'h-9 px-3 text-sm gap-1.5',
    md: 'h-11 px-5 text-sm gap-2',
    lg: 'h-12 px-6 text-base gap-2',
};

const Button = ({
    variant = 'primary',
    size = 'md',
    to,
    href,
    type = 'button',
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    children,
    ...rest
}) => {
    const classes = [
        'inline-flex items-center justify-center rounded-lg font-semibold transition-colors duration-200',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
        'disabled:opacity-60 disabled:cursor-not-allowed aria-disabled:opacity-60 aria-disabled:pointer-events-none',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth ? 'w-full' : '',
        className,
    ].join(' ');

    const content = (
        <>
            {loading && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
            {children}
        </>
    );

    if (to) {
        return (
            <Link to={to} className={classes} aria-disabled={disabled || undefined} {...rest}>
                {content}
            </Link>
        );
    }
    if (href) {
        return (
            <a href={href} className={classes} aria-disabled={disabled || undefined} {...rest}>
                {content}
            </a>
        );
    }
    return (
        <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
            {content}
        </button>
    );
};

Button.propTypes = {
    variant: PropTypes.oneOf(['primary', 'secondary', 'ghost', 'danger', 'accent']),
    size: PropTypes.oneOf(['sm', 'md', 'lg']),
    to: PropTypes.string,
    href: PropTypes.string,
    type: PropTypes.oneOf(['button', 'submit', 'reset']),
    loading: PropTypes.bool,
    disabled: PropTypes.bool,
    fullWidth: PropTypes.bool,
    className: PropTypes.string,
    children: PropTypes.node,
};

export default Button;
