import { rows as systemRows } from '../node/dashboard-display.js';

export const MAX_DISPLAY_BACKUP_BYTES = 64 * 1024;
const keys = ['bpm.theme', 'bpm.peerTable.display', 'bpm.system.display', 'bpm.performancePreset', 'bpm.displayDensity', 'bpm.distribution.direction'];
const booleans = new Set(['oceanLightBlue', 'gridVisible', 'hudSolidBg', 'showDonutLegends', 'autoFitColumns', 'showAntarcticaPeers']);
const numeric = new Set(['shimmerStrength', 'pulseDepthIn', 'pulseDepthOut', 'pulseSpeedIn', 'pulseSpeedOut', 'asLineWidth', 'asLineFan', 'landHue', 'landBright', 'snowPoles', 'oceanHue', 'oceanBright', 'gridThickness', 'gridHue', 'gridBright', 'borderScale', 'borderHue', 'panelOpacity', 'maxPeerRows']);
/** @param {unknown} value @returns {value is Record<string, unknown>} */
const object = value => typeof value === 'object' && value !== null && !Array.isArray(value);
/** @param {unknown} value @returns {value is string} */
const column = value => typeof value === 'string' && /^[a-z][a-z0-9_]{0,63}$/.test(value);
const invalid = () => new Error('Invalid or unsupported browser display backup.');
/** @param {string} key @param {unknown} value @returns {unknown} */
function validate(key, value) {
    if (key === 'bpm.theme') { if (!['dark', 'light', 'oled', 'midnight'].includes(/** @type {string} */ (value))) throw invalid(); return value; }
    if (key === 'bpm.performancePreset') { if (!['full', 'reduced', 'static'].includes(/** @type {string} */ (value))) throw invalid(); return value; }
    if (key === 'bpm.displayDensity') { if (!['comfortable', 'compact'].includes(/** @type {string} */ (value))) throw invalid(); return value; }
    if (key === 'bpm.distribution.direction') { if (!['all', 'inbound', 'outbound'].includes(/** @type {string} */ (value))) throw invalid(); return value; }
    if (!object(value)) throw invalid();
    /** @type {Record<string, unknown>} */ const parsed = {};
    for (const [field, item] of Object.entries(value)) {
        if (key === 'bpm.system.display') {
            if (!systemRows.some(row => row.id === field) || typeof item !== 'boolean') throw invalid();
        } else if (booleans.has(field)) { if (typeof item !== 'boolean') throw invalid(); }
        else if (numeric.has(field)) {
            const max = field.endsWith('Hue') ? 360 : ['shimmerStrength', 'pulseDepthIn', 'pulseDepthOut'].includes(field) ? 1 : field === 'maxPeerRows' ? 40 : 100;
            if (typeof item !== 'number' || !Number.isFinite(item) || item < (field === 'maxPeerRows' ? 3 : 0) || item > max) throw invalid();
        } else if (field === 'visibleColumns') {
            if (!Array.isArray(item) || !item.length || item.length > 64 || !item.every(column) || new Set(item).size !== item.length) throw invalid();
        } else if (field === 'userColumnWidths') {
            if (!object(item) || Object.keys(item).length > 64 || Object.entries(item).some(([name, width]) => !column(name) || typeof width !== 'number' || !Number.isFinite(width) || width < 20 || width > 400)) throw invalid();
        } else throw invalid();
        parsed[field] = item;
    }
    return parsed;
}
/** Export only display choices, never arbitrary bpm.* storage, private queries,
 * management broadcasts, caches, credentials or cookies.
 * @param {Pick<Storage,'getItem'>} [storage] */
export function exportDisplayPreferences(storage = globalThis.localStorage) {
    /** @type {Record<string, unknown>} */ const values = {};
    for (const key of keys) {
        const raw = storage.getItem(key);
        if (raw === null) continue;
        const value = key === 'bpm.peerTable.display' || key === 'bpm.system.display' ? JSON.parse(raw) : raw;
        values[key] = validate(key, value);
    }
    return JSON.stringify({ format: 'bpm-display', version: 1, values }, null, 2) + '\n';
}
/** Validate the entire import before writing. Roll back earlier writes if a
 * browser quota/storage failure interrupts installation.
 * @param {string} text */
function parseDisplayPreferences(text) {
    if (new TextEncoder().encode(text).length > MAX_DISPLAY_BACKUP_BYTES) throw invalid();
    let data; try { data = JSON.parse(text); } catch { throw invalid(); }
    if (!object(data) || Object.keys(data).length !== 3 || data.format !== 'bpm-display' || data.version !== 1 || !object(data.values)) throw invalid();
    /** @type {[string,string][]} */ const writes = [];
    for (const [key, value] of Object.entries(data.values)) {
        if (!keys.includes(key)) throw invalid();
        const parsed = validate(key, value);
        writes.push([key, typeof parsed === 'string' ? parsed : JSON.stringify(parsed)]);
    }
    return writes;
}
/** @param {string} text */
export function inspectDisplayPreferences(text) { return { keys: parseDisplayPreferences(text).map(([key]) => key) }; }
/** @param {string} text @param {Pick<Storage,'getItem'|'setItem'|'removeItem'>} [storage] */
export function importDisplayPreferences(text, storage = globalThis.localStorage) {
    const writes = parseDisplayPreferences(text);
    const previous = writes.map(([key]) => [key, storage.getItem(key)]);
    try { for (const [key, value] of writes) storage.setItem(key, value); }
    catch (error) {
        for (const [key, value] of previous) {
            try { if (value === null) storage.removeItem(/** @type {string} */ (key)); else storage.setItem(/** @type {string} */ (key), /** @type {string} */ (value)); } catch { /* Original storage failure remains visible. */ }
        }
        throw error;
    }
    return { imported: writes.map(([key]) => key) };
}
