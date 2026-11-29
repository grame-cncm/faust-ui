import AbstractInputItem from "./AbstractInputItem";
import type { LayoutProps } from "../types";

export default class Radio extends AbstractInputItem {
    /**
     * A radio menu takes the orientation of its slider, as the Faust manual
     * states: an `hslider` lays its buttons out in a row, one grid unit per
     * entry, a `vslider` or an `nentry` in a column.
     */
    layout: LayoutProps = this.type === "hslider"
        ? { type: "radio", width: Math.max(2, Radio.countEntries(this.meta)), height: 1, sizing: "horizontal" }
        : { type: "radio", width: 2, height: 2, sizing: "both" };
    /**
     * Number of entries in the `radio{...}` style meta.
     */
    static countEntries(meta: { style?: string }[] = []) {
        const style = meta.find(m => m.style?.startsWith("radio"))?.style || "";
        return (style.match(/'[^']*'\s*:/g) || []).length;
    }
}
