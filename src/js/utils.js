// ══════════════════════════════════════════
// SHARED FORMATTING UTILITIES
// Loaded first (before state.js and all consumers) so the helpers
// below are available as globals to every other script on the page.
// ══════════════════════════════════════════

// Format a number as an Indian Rupee string: '₹1,23,456'.
// Preserves the exact output of the previous inline pattern:
//   '₹' + Number(x).toLocaleString('en-IN')
function formatINR(n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN');
}

// Format a number using the Indian locale grouping (no currency symbol).
// Preserves the exact output of the previous inline pattern:
//   Number(x).toLocaleString('en-IN')
function formatNum(n) {
    return Number(n || 0).toLocaleString('en-IN');
}


// Compatibility alias used by some UI snippets (canonical formatRupee lives in products.js).
if (typeof window !== 'undefined') {
    window.formatRupee = window.formatRupee || function (n) {
        return Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    };
}
