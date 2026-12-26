// ==========================================================================
// CANVAS WALL PREVIEW
// One-shot, debounced running-bond rendering for the estimator and designer.
// No animation loop: each change invalidates a single requestAnimationFrame.
// ==========================================================================

(function () {
    'use strict';

    function finiteNumber(value, fallback) {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
    }

    function roundedRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function paint(canvas, options) {
        if (!canvas || !canvas.getContext) return;
        const opts = options || {};
        const lenFt = finiteNumber(opts.length, 20);
        const heightFt = finiteNumber(opts.height, 10);
        const thickness = finiteNumber(opts.thickness, 9);
        const openings = Math.max(0, finiteNumber(opts.openings, 0));
        if (!(lenFt > 0) || !(heightFt > 0)) return;

        const rect = canvas.getBoundingClientRect();
        const cssWidth = Math.max(240, Math.round(rect.width || canvas.parentElement?.clientWidth || 720));
        const cssHeight = Math.round(cssWidth * (canvas.height && canvas.width ? canvas.height / canvas.width : .44));
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssWidth, cssHeight);

        const pad = Math.max(16, cssWidth * .035);
        const labelH = 28;
        const wallW = cssWidth - pad * 2;
        const wallH = cssHeight - pad * 2 - labelH;
        const wallX = pad;
        const wallY = pad;

        ctx.fillStyle = '#f8eee6';
        roundedRect(ctx, 0, 0, cssWidth, cssHeight, 14);
        ctx.fill();

        // Preserve a readable running bond instead of drawing thousands of cells.
        const cols = Math.min(44, Math.max(8, Math.round(lenFt * 1.15)));
        const rows = Math.min(24, Math.max(6, Math.round(heightFt * 1.15)));
        const cellW = wallW / cols;
        const cellH = Math.min(wallH / rows, cellW * .48);
        const actualH = rows * cellH;
        const actualY = wallY + (wallH - actualH) / 2;

        ctx.save();
        roundedRect(ctx, wallX, actualY, wallW, actualH, 5);
        ctx.clip();
        for (let row = 0; row < rows; row++) {
            const offset = row % 2 ? -cellW / 2 : 0;
            for (let col = -1; col <= cols; col++) {
                const x = wallX + offset + col * cellW;
                const y = actualY + row * cellH;
                const tone = (row + col + 40) % 3;
                ctx.fillStyle = tone === 0 ? '#b33614' : (tone === 1 ? '#c8460a' : '#9b2c0e');
                ctx.strokeStyle = '#782309';
                ctx.lineWidth = .55;
                roundedRect(ctx, x + .7, y + .7, cellW - 1.4, cellH - 1.4, 1.4);
                ctx.fill();
                ctx.stroke();
            }
        }
        ctx.restore();

        // Show openings as a single schematic cutout; quantity stays exact in the estimator.
        if (openings > 0) {
            const gross = lenFt * heightFt;
            const ratio = Math.min(.48, openings / gross);
            const openW = wallW * Math.min(.55, Math.max(.18, Math.sqrt(ratio) * 1.4));
            const openH = Math.min(actualH * .62, (wallW * actualH * ratio) / Math.max(openW, 1));
            const openX = wallX + (wallW - openW) / 2;
            const openY = actualY + (actualH - openH) / 2;
            ctx.fillStyle = '#f8eee6';
            ctx.fillRect(openX, openY, openW, openH);
            ctx.strokeStyle = '#6d4b3b';
            ctx.lineWidth = 1;
            ctx.strokeRect(openX, openY, openW, openH);
        }

        ctx.strokeStyle = '#7a281e';
        ctx.lineWidth = 1;
        ctx.strokeRect(wallX, actualY, wallW, actualH);
        ctx.fillStyle = '#6d3e2e';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
            `${lenFt.toFixed(lenFt % 1 ? 1 : 0)} ft × ${heightFt.toFixed(heightFt % 1 ? 1 : 0)} ft · ${thickness} in${openings ? ` · ${openings} sq ft openings` : ''}`,
            cssWidth / 2,
            cssHeight - 8
        );

        canvas.setAttribute('aria-label', `Running-bond preview for a ${lenFt.toFixed(1)} by ${heightFt.toFixed(1)} foot wall, ${thickness} inches thick${openings ? `, with ${openings} square feet of openings` : ''}`);
    }

    function controller(canvas, readOptions, debounceMs) {
        if (!canvas) return null;
        let timer = null;
        let frame = null;
        let lastKey = '';

        function flush() {
            frame = null;
            const options = readOptions();
            const key = JSON.stringify(options);
            if (key === lastKey) return;
            lastKey = key;
            paint(canvas, options);
        }

        function schedule() {
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (frame !== null) return;
                frame = window.requestAnimationFrame(flush);
            }, debounceMs == null ? 120 : debounceMs);
        }

        function resize() {
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (frame !== null) return;
                frame = window.requestAnimationFrame(flush);
            }, 80);
        }

        schedule();
        return { schedule, resize, paint: flush };
    }

    window.GBWallPreview = { paint, controller };
    window.drawWallPreview = function drawWallPreview(lenFt, htFt, thick, openings) {
        const canvas = document.getElementById('wallPreviewCanvas');
        paint(canvas, { length: lenFt, height: htFt, thickness: thick, openings: openings || 0 });
        if (window.Gurukripa3D && typeof window.Gurukripa3D.updateWall === 'function') {
            window.Gurukripa3D.updateWall({ lenFt: lenFt, htFt: htFt, thick: thick, openings: openings || 0 });
        }
    };

    function readEstimatorOptions() {
        const unit = document.getElementById('calcUnit')?.value === 'm' ? 3.28084 : 1;
        return {
            length: finiteNumber(document.getElementById('calcLength')?.value, 20) * unit,
            height: finiteNumber(document.getElementById('calcHeight')?.value, 10) * unit,
            thickness: finiteNumber(document.getElementById('calcThickness')?.value, 9),
            openings: Math.max(0, finiteNumber(document.getElementById('calcOpenings')?.value, 0)) * (unit === 3.28084 ? 10.7639 : 1)
        };
    }

    function init() {
        const canvas = document.getElementById('wallPreviewCanvas');
        if (!canvas) return;
        const control = controller(canvas, readEstimatorOptions);
        ['calcLength', 'calcHeight', 'calcThickness', 'calcOpenings', 'calcUnit', 'calcRate', 'calcBrickType'].forEach((id) => {
            const input = document.getElementById(id);
            if (!input) return;
            input.addEventListener(id === 'calcUnit' || id === 'calcThickness' || id === 'calcBrickType' ? 'change' : 'input', control.schedule, { passive: true });
        });
        window.addEventListener('resize', control.resize, { passive: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
