/**
 * Lucide icons (https://lucide.dev, ISC licence), copied as inline SVG so the app needs no icon package.
 * Each takes the usual SVG props; size them with a `size-*` class.
 */

function LucideIcon({ children, ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            {...props}
        >
            {children}
        </svg>
    );
}

export function ChevronDownIcon(props) {
    return (
        <LucideIcon {...props}>
            <path d="m6 9 6 6 6-6" />
        </LucideIcon>
    );
}

export function CopyIcon(props) {
    return (
        <LucideIcon {...props}>
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </LucideIcon>
    );
}

export function CheckIcon(props) {
    return (
        <LucideIcon {...props}>
            <path d="M20 6 9 17l-5-5" />
        </LucideIcon>
    );
}

export function LoaderCircleIcon(props) {
    return (
        <LucideIcon {...props}>
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </LucideIcon>
    );
}
