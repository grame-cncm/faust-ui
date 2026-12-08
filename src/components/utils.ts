export const toMIDI = (f: number) => ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][(f % 12 + 12) % 12] + (Math.floor(f / 12) - 2);
export const toRad = (degrees: number) => degrees * Math.PI / 180;
export const atodb = (a: number) => 20 * Math.log10(a);
export const dbtoa = (db: number) => 10 ** (db / 20);
export const denormalize = (x: number, min: number, max: number) => min + (max - min) * x;
export const normalize = (x: number, min: number, max: number) => (x - min) / (max - min) || 0;
/**
 * Number of whole steps in `x`, tolerating the error of floating-point division (0.3 / 0.1 = 2.9999999999999996)
 */
export const countSteps = (x: number, step: number) => Math.floor(x / step + 1e-9);
/**
 * Number of decimals needed to write `x` (0.25 → 2, 440 → 0, 1e-7 → 7)
 */
export const decimals = (x: number) => {
    const [mantissa, exponent] = x.toExponential().split("e");
    return Math.max(0, (mantissa.split(".")[1] || "").length - +exponent);
};
export const normLog = (x: number, min: number, max: number) => {
    const normalized = normalize(x, min, max);
    const logMin = Math.log(Math.max(Number.EPSILON, min));
    const logMax = Math.log(Math.max(Number.EPSILON, max));
    const vLog = denormalize(normalized, logMin, logMax);
    const v = Math.exp(vLog);
    return Math.max(min, Math.min(max, v));
};
export const iNormLog = (vIn: number, min: number, max: number) => {
    const v = Math.max(min, Math.min(max, vIn));
    const vLog = Math.log(Math.max(Number.EPSILON, v));
    const logMin = Math.log(Math.max(Number.EPSILON, min));
    const logMax = Math.log(Math.max(Number.EPSILON, max));
    const normalized = normalize(vLog, logMin, logMax);
    return denormalize(normalized, min, max);
};
/**
 * e^x as the C++ ExpValueConverter takes it: capped at the largest double,
 * so a large bound does not turn into Infinity.
 */
const cappedExp = (x: number) => Math.min(Number.MAX_VALUE, Math.exp(x));
/**
 * Exponential scale, from a linear position (in min..max units) to the value,
 * as the C++ ExpValueConverter of faust's architecture/faust/gui/ValueConverter.h:
 * the natural log of a linear interpolation between e^min and e^max. Falls
 * back to linear when e^min and e^max cannot be told apart.
 */
export const normExp = (x: number, min: number, max: number) => {
    const eMin = cappedExp(min);
    const eMax = cappedExp(max);
    if (!(eMax > eMin)) return Math.max(min, Math.min(max, x));
    const v = Math.log(denormalize(normalize(x, min, max), eMin, eMax));
    return Math.max(min, Math.min(max, v));
};
/**
 * Exponential scale, from the value to its linear position (in min..max
 * units): the inverse of normExp.
 */
export const iNormExp = (vIn: number, min: number, max: number) => {
    const eMin = cappedExp(min);
    const eMax = cappedExp(max);
    const v = Math.max(min, Math.min(max, vIn));
    if (!(eMax > eMin)) return v;
    return denormalize(normalize(cappedExp(v), eMin, eMax), min, max);
};
export const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number | number[]) => {
    const radii = [0, 0, 0, 0];
    if (typeof radius === "number") radii.fill(radius);
    else radius.forEach((v, i) => radii[i] = v);
    ctx.beginPath();
    ctx.moveTo(x + radii[0], y);
    ctx.lineTo(x + width - radii[1], y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radii[1]);
    ctx.lineTo(x + width, y + height - radii[2]);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radii[2], y + height);
    ctx.lineTo(x + radii[3], y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radii[3]);
    ctx.lineTo(x, y + radii[0]);
    ctx.quadraticCurveTo(x, y, x + radii[0], y);
    ctx.closePath();
    ctx.stroke();
};
export const fillRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number | number[]) => {
    const radii = [0, 0, 0, 0];
    if (typeof radius === "number") radii.fill(radius);
    else radius.forEach((v, i) => radii[i] = v);
    ctx.beginPath();
    ctx.moveTo(x + radii[0], y);
    ctx.lineTo(x + width - radii[1], y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radii[1]);
    ctx.lineTo(x + width, y + height - radii[2]);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radii[2], y + height);
    ctx.lineTo(x + radii[3], y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radii[3]);
    ctx.lineTo(x, y + radii[0]);
    ctx.quadraticCurveTo(x, y, x + radii[0], y);
    ctx.closePath();
    ctx.fill();
};
/**
 * A color as red, green and blue, from 0 to 255
 */
export type FaustUIRGB = [number, number, number];
/**
 * A color of the `color` metadata, as red, green and blue from 0 to 255.
 * Accepts the form faust2ios reads, "r g b" with decimal components
 * (architecture/iOS/iOS/FICocoaUI.h), and "#RRGGBB". Returns null otherwise.
 */
export const parseColor = (value: string): FaustUIRGB | null => {
    if (typeof value !== "string") return null;
    const text = value.trim();
    const hex = text.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)];
    const components = text.split(/\s+/);
    if (components.length !== 3 || !components.every(c => /^\d+$/.test(c))) return null;
    return components.map(c => Math.min(255, +c)) as FaustUIRGB;
};
/**
 * The CSS form of a color
 */
export const toCSSColor = ([r, g, b]: FaustUIRGB) => `rgb(${r}, ${g}, ${b})`;
/**
 * WCAG relative luminance, from 0 (black) to 1 (white)
 */
export const luminance = (rgb: FaustUIRGB) => {
    const [r, g, b] = rgb.map((c) => {
        const x = c / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/**
 * Above this luminance a color counts as light
 */
const lightLuminance = 0.35;
/**
 * The color of a text written on `rgb`: dark on a light color, light on a dark one
 */
export const textColorOn = (rgb: FaustUIRGB) => (luminance(rgb) > lightLuminance ? "rgba(18, 18, 18, 0.85)" : "rgba(255, 255, 255, 0.85)");
/**
 * A shade of `rgb` that stands out from it: darker for a light color, lighter for a dark one.
 * The widgets of a colored group take it as their accent, so that it shows on the panel.
 */
export const shadeOf = (rgb: FaustUIRGB): FaustUIRGB => {
    const light = luminance(rgb) > lightLuminance;
    const target = light ? 0 : 255;
    const amount = light ? 0.45 : 0.55;
    return rgb.map(c => Math.round(c + (target - c) * amount)) as FaustUIRGB;
};
