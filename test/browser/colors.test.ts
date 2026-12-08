import { afterEach, beforeEach, describe, expect, it } from "vitest";
import FaustUI from "../../src/FaustUI";
import type Group from "../../src/components/Group";
import type HSlider from "../../src/components/HSlider";
import { shadeOf } from "../../src/components/utils";
import { group, hslider, nextFrames } from "../helpers";

let root: HTMLDivElement;
let faustUI: FaustUI;
beforeEach(async () => {
    root = document.createElement("div");
    Object.assign(root.style, { position: "relative", width: "800px", height: "400px" });
    document.body.appendChild(root);
    faustUI = new FaustUI({
        root,
        ui: [{ ...group("vgroup", "Colored", [hslider("h", 1)]), meta: [{ color: "214 40 40" }] }] as never,
        listenWindowResize: false,
        listenWindowMessage: false
    });
    await nextFrames();
});
afterEach(() => {
    faustUI.destroy();
    root.remove();
});

describe("color metadata of a group, rendered", () => {
    it("paints the panel over the stylesheet's background", () => {
        const top = faustUI.faustUIRoot.children[0] as Group;
        expect(getComputedStyle(top.container).backgroundColor).toBe("rgb(214, 40, 40)");
    });

    it("draws the filled part of a slider in the shade of the color", async () => {
        const slider = faustUI.componentMap["/h"][0] as HSlider;
        slider.setState({ value: 1 });
        await nextFrames();
        const [left, top, width, height] = slider.interactionRect;
        const ratio = window.devicePixelRatio || 1;
        const pixel = Array.from(slider.ctx.getImageData((left + 0.25 * width) * ratio, (top + 0.5 * height) * ratio, 1, 1).data);
        expect(pixel).toEqual([...shadeOf([214, 40, 40]), 255]);
    });
});
