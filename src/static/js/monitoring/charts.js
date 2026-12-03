import { chart, date } from './presentation.js';
import { fmtBytes } from '../core/format.js';

/** @typedef {{time:number;first:number|null;second:number|null;partial?:boolean;sample_count?:number;expected_samples?:number}} Sample */
/** @param {Sample[]} samples @param {number} time */
export function nearestSample(samples, time) {
    if (!samples.length) return -1;
    let low = 0, high = samples.length - 1;
    while (low < high) { const middle = Math.floor((low + high) / 2); if (samples[middle].time < time) low = middle + 1; else high = middle; }
    return low > 0 && Math.abs(samples[low-1].time-time) < Math.abs(samples[low].time-time) ? low-1 : low;
}
/** Interactive bounded SVG uses one focusable plot, rather than a control for every sample.
 * @param {HTMLElement} host @param {Sample[]} input
 * @param {{title:string;first:string;second:string;traffic?:boolean;markers?:import('../../../server/monitoring/types').HistoryMarker[];range:{from:number;to:number};onRange:(range:{from:number;to:number})=>void}} options */
export function mount(host, input, options) {
    const samples = input.filter(sample=>Number.isFinite(sample.time)).slice().sort((left,right)=>left.time-right.time).slice(0,1000);
    host.innerHTML = chart(samples, options);
    const found = host.querySelector('svg'); if (!found || !samples.length) return () => {};
    const svg = found;
    const start = samples[0].time, end = samples.at(-1)?.time || start;
    const intervals = samples.slice(1).map((sample,index)=>sample.time-samples[index].time).filter(value=>value>0).sort((a,b)=>a-b);
    const width = intervals[Math.floor(intervals.length/2)] || 60;
    let index = 0, anchor = 0, fromIndex = 0, toIndex = 0, dragging = false, pinned = false;
    let frame = 0;
    svg.setAttribute('tabindex','0'); svg.setAttribute('aria-label', `${options.title}; Arrow keys inspect samples, Home and End jump, Shift plus arrows selects an interval.`);
    const ns = 'http://www.w3.org/2000/svg';
    const markerGroup = document.createElementNS(ns,'g'); markerGroup.setAttribute('aria-hidden','true'); markerGroup.classList.add('monitoring-markers');
    /** @param {number} time */
    const xAt = time => 45 + (time-start)/Math.max(1,end-start)*650;
    for (const marker of (options.markers || []).slice(0,200)) {
        if (marker.end_time < start || marker.time > end) continue;
        const rect = document.createElementNS(ns,'rect'); rect.setAttribute('x',String(Math.max(45,xAt(marker.time)))); rect.setAttribute('y','20'); rect.setAttribute('height','135'); rect.setAttribute('width',String(Math.max(2,Math.min(695,xAt(marker.end_time))-Math.max(45,xAt(marker.time))))); rect.setAttribute('class',`monitoring-marker monitoring-marker-${marker.kind}`);
        const title = document.createElementNS(ns,'title'); title.textContent = `${marker.label} · ${marker.count} · ${date(marker.time)}`; rect.appendChild(title); markerGroup.appendChild(rect);
    }
    svg.insertBefore(markerGroup,svg.firstChild);
    const selection = document.createElementNS(ns,'rect'); selection.setAttribute('y','20'); selection.setAttribute('height','135'); selection.setAttribute('class','monitoring-chart-selection'); svg.appendChild(selection);
    const cursor = document.createElementNS(ns,'path'); cursor.setAttribute('class','monitoring-chart-cursor'); svg.appendChild(cursor);
    const readout = document.createElement('p'); readout.className = 'monitoring-chart-readout'; readout.setAttribute('role','status'); readout.setAttribute('aria-live','polite'); host.appendChild(readout);
    const hint = document.createElement('p'); hint.className='monitoring-note'; hint.textContent='Point or use Arrow/Home/End for exact values. Drag, or use Shift + arrows, to select an interval. Values are interval averages; shaded gaps and partial samples are incomplete.'; host.appendChild(hint);
    const actions = document.createElement('div'); actions.className='monitoring-pagination';
    const related = document.createElement('button'); related.type='button'; related.className='dialog-btn'; related.textContent='View related events';
    const reset = document.createElement('button'); reset.type='button'; reset.className='dialog-btn'; reset.textContent='Reset selection'; actions.append(related,reset); host.appendChild(actions);
    const markerNote = document.createElement('p'); markerNote.className='monitoring-note'; markerNote.textContent='Markers: policy activity, alert intervals, and observation gaps. Nearby events do not prove a causal link.'; if (options.markers?.length) host.appendChild(markerNote);
    /** @param {number|null} value */
    const format = value => value === null || !Number.isFinite(value) ? 'Unavailable' : options.traffic ? `${fmtBytes(value)}/s` : value.toLocaleString(undefined,{maximumFractionDigits:2});
    function render() {
        const sample = samples[index], x = xAt(sample.time);
        cursor.setAttribute('d',`M${x} 20V155`);
        const left=xAt(samples[fromIndex].time), right=xAt(samples[toIndex].time+width);
        selection.setAttribute('x',String(left)); selection.setAttribute('width',String(Math.max(2,Math.min(695,right)-left)));
        readout.textContent = `${date(sample.time)} · ${options.first}: ${format(sample.first)} · ${options.second}: ${format(sample.second)}${sample.partial ? ` · Partial coverage (${sample.sample_count ?? '?'} / ${sample.expected_samples ?? '?'} samples)` : ''}. Selected ${date(samples[fromIndex].time)} — ${date(Math.min(options.range.to,samples[toIndex].time+width))}.`;
    }
    /** @param {PointerEvent} event */
    function atPointer(event) { const rect=svg.getBoundingClientRect(); const position=(event.clientX-rect.left)/rect.width*720; return nearestSample(samples,start+Math.max(0,Math.min(1,(position-45)/650))*(end-start)); }
    /** @param {PointerEvent} event */
    function onMove(event) { if (pinned && !dragging) return; index=atPointer(event); if(dragging){fromIndex=Math.min(anchor,index);toIndex=Math.max(anchor,index);} if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();}); }
    /** @param {PointerEvent} event */
    function onDown(event) { dragging=true;pinned=false;index=anchor=atPointer(event);fromIndex=toIndex=index;svg.setPointerCapture?.(event.pointerId);render(); }
    function onUp() { dragging=false;pinned=true;render(); }
    /** @param {KeyboardEvent} event */
    function onKey(event) {
        if(event.key==='Escape'){pinned=false;return;}
        if(!['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(event.key))return;
        event.preventDefault();
        if(event.key==='Home')index=0; else if(event.key==='End')index=samples.length-1; else if(event.key==='ArrowLeft')index=Math.max(0,index-1); else if(event.key==='ArrowRight')index=Math.min(samples.length-1,index+1);
        if(event.shiftKey){fromIndex=Math.min(anchor,index);toIndex=Math.max(anchor,index);} else {anchor=index;fromIndex=toIndex=index;}
        pinned=true;render();
    }
    const onRelated=()=>options.onRange({from:Math.max(options.range.from,samples[fromIndex].time),to:Math.min(options.range.to,samples[toIndex].time+width)});
    const onReset=()=>{index=anchor=fromIndex=toIndex=0;pinned=false;render();};
    svg.addEventListener('pointermove',onMove);svg.addEventListener('pointerdown',onDown);svg.addEventListener('pointerup',onUp);svg.addEventListener('pointercancel',onUp);svg.addEventListener('keydown',onKey);related.addEventListener('click',onRelated);reset.addEventListener('click',onReset);render();
    return ()=>{if(frame)cancelAnimationFrame(frame);svg.removeEventListener('pointermove',onMove);svg.removeEventListener('pointerdown',onDown);svg.removeEventListener('pointerup',onUp);svg.removeEventListener('pointercancel',onUp);svg.removeEventListener('keydown',onKey);related.removeEventListener('click',onRelated);reset.removeEventListener('click',onReset);};
}
