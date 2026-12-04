/** Coalesce invalidations and sleep completely while a surface is covered.
 * draw returns the delay until another necessary frame, or null to stay idle.
 * @param {{draw:(time:number)=>number|null, requestFrame:(callback:FrameRequestCallback)=>number,
 * cancelFrame:(id:number)=>void, setTimer:(callback:()=>void, delay:number)=>number,
 * clearTimer:(id:number)=>void}} options
 */
export function create(options) {
    let running = false, visible = true, dirty = false;
    /** @type {number|null} */
    let frame = null;
    /** @type {number|null} */
    let timer = null;
    function cancel() {
        if (frame !== null) options.cancelFrame(frame);
        if (timer !== null) options.clearTimer(timer);
        frame = timer = null;
    }
    function request() {
        if (!running || !visible || frame !== null) return;
        frame = options.requestFrame(time => {
            frame = null;
            if (!running || !visible) return;
            dirty = false;
            const delay = options.draw(time);
            if (!running || !visible) return;
            if (dirty || delay === 0) request();
            else if (delay !== null && Number.isFinite(delay) && delay > 0) {
                timer = options.setTimer(() => { timer = null; request(); }, delay);
            }
        });
    }
    return Object.freeze({
        invalidate() {
            dirty = true;
            if (timer !== null) { options.clearTimer(timer); timer = null; }
            request();
        },
        /** @param {boolean} value */
        setVisible(value) {
            if (visible === value) return;
            visible = value;
            if (!visible) cancel();
            else { dirty = true; request(); }
        },
        start() { if (running) return; running = true; dirty = true; request(); },
        stop() { running = false; cancel(); },
        get pending() { return frame !== null || timer !== null; },
    });
}
