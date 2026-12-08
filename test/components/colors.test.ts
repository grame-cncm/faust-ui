// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FaustUIItem } from "@grame/faustwasm";
import FaustUI from "../../src/FaustUI";
import type AbstractItem from "../../src/components/AbstractItem";
import Button from "../../src/components/Button";
import type Group from "../../src/components/Group";
import HSlider from "../../src/components/HSlider";
import Knob from "../../src/components/Knob";
import Menu from "../../src/components/Menu";
import VBargraph from "../../src/components/VBargraph";
import { shadeOf, textColorOn, toCSSColor } from "../../src/components/utils";
import { button, checkbox, fakeContext2D, group, hbargraph, hslider, knob, menu, mount, nentry, radio, vbargraph, vslider } from "../helpers";

beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => fakeContext2D() as any);
});
afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
});

type RGB = [number, number, number];
const red: RGB = [214, 40, 40];
const cream: RGB = [244, 241, 222];
const withMeta = (item: FaustUIItem, ...meta: object[]) => ({ ...item, meta: [...((item as any).meta || []), ...meta] } as FaustUIItem);
const colored = (rgb: RGB) => ({ color: rgb.join(" ") });
/**
 * Mounts `ui`, and returns its first group and the component of each address
 */
const mountUI = (...ui: FaustUIItem[]) => {
    const { root, emitter } = mount(ui);
    const get = <T = AbstractItem<any>>(path: string) => emitter.componentMap[path][0] as unknown as T;
    return { top: root.children[0] as Group, get };
};
const defaults = (component: { defaultProps: { style: any } }) => component.defaultProps.style;

describe("color metadata", () => {
    describe("on a group", () => {
        it("colors its panel and writes its label to stand out from it", () => {
            const { top } = mountUI(withMeta(group("vgroup", "G", [hslider("h")]), colored(red)));
            expect(top.container.style.backgroundColor).toBe("rgb(214, 40, 40)");
            expect(top.state.style.labelcolor).toBe(textColorOn(red));
        });

        it("gives its widgets a shade of it as their accent, and labels that stand out from the panel", () => {
            const { get } = mountUI(withMeta(group("vgroup", "G", [
                hslider("h"), vslider("v"), knob("k"), button("b"), checkbox("c"), nentry("n"), menu("m"), radio("r")
            ]), colored(red)));
            const accent = toCSSColor(shadeOf(red));
            expect(get("/h").state.style.sliderbgoncolor).toBe(accent);
            expect(get("/v").state.style.sliderbgoncolor).toBe(accent);
            expect(get("/k").state.style.knoboncolor).toBe(accent);
            ["/b", "/c"].forEach((path) => {
                expect(get(path).state.style.bgoncolor).toBe(accent);
                expect(get(path).state.style.borderoncolor).toBe(accent);
                expect(get(path).state.style.textoncolor).toBe(textColorOn(shadeOf(red)));
            });
            ["/n", "/m", "/r"].forEach(path => expect(get(path).state.style.bordercolor).toBe(accent));
            ["/h", "/v", "/k", "/n", "/m", "/r"].forEach(path => expect(get(path).state.style.labelcolor).toBe(textColorOn(red)));
        });

        it("writes dark labels on a light panel", () => {
            const { get } = mountUI(withMeta(group("vgroup", "G", [hslider("h")]), colored(cream)));
            expect(get("/h").state.style.labelcolor).toBe(textColorOn(cream));
            expect(textColorOn(cream)).not.toBe(textColorOn(red));
        });

        it("leaves the cold-to-hot colors of its bargraphs, which tell the level", () => {
            const { get } = mountUI(withMeta(group("vgroup", "G", [vbargraph("v"), hbargraph("h")]), colored(red)));
            ["/v", "/h"].forEach((path) => {
                const { coldcolor, warmcolor, hotcolor } = get(path).state.style;
                expect([coldcolor, warmcolor, hotcolor]).toEqual([defaults(VBargraph).coldcolor, defaults(VBargraph).warmcolor, defaults(VBargraph).hotcolor]);
            });
        });

        it("reads #RRGGBB as r g b", () => {
            const { top, get } = mountUI(withMeta(group("vgroup", "G", [hslider("h")]), { color: "#D62828" }));
            expect(top.container.style.backgroundColor).toBe("rgb(214, 40, 40)");
            expect(get("/h").state.style.sliderbgoncolor).toBe(toCSSColor(shadeOf(red)));
        });

        it("passes its accent to a subgroup without color, but not its panel", () => {
            const { top, get } = mountUI(withMeta(group("vgroup", "G", [group("hgroup", "S", [hslider("h")])]), colored(red)));
            const sub = top.children[0] as Group;
            expect(sub.container.style.backgroundColor).toBe("");
            expect(sub.state.style.labelcolor).toBe("rgba(255, 255, 255, 0.7)");
            expect(get("/h").state.style.sliderbgoncolor).toBe(toCSSColor(shadeOf(red)));
            // The label is on the subgroup's panel, which keeps its own color
            expect(get("/h").state.style.labelcolor).toBe(defaults(HSlider).labelcolor);
        });

        it("gives way to the color of a subgroup", () => {
            const { top, get } = mountUI(withMeta(group("vgroup", "G", [withMeta(group("hgroup", "S", [hslider("h")]), colored(cream))]), colored(red)));
            expect((top.children[0] as Group).container.style.backgroundColor).toBe("rgb(244, 241, 222)");
            expect(get("/h").state.style.sliderbgoncolor).toBe(toCSSColor(shadeOf(cream)));
            expect(get("/h").state.style.labelcolor).toBe(textColorOn(cream));
        });
    });

    describe("on a widget", () => {
        it("is its main color, as on faust2ios", () => {
            const { get } = mountUI(group("vgroup", "G", [
                withMeta(hslider("h"), colored(red)), withMeta(knob("k"), colored(red)), withMeta(button("b"), colored(red)), withMeta(menu("m"), colored(red))
            ]));
            expect(get("/h").state.style.sliderbgoncolor).toBe("rgb(214, 40, 40)");
            expect(get("/k").state.style.knoboncolor).toBe("rgb(214, 40, 40)");
            expect(get("/b").state.style.bgoncolor).toBe("rgb(214, 40, 40)");
            expect(get("/b").state.style.borderoncolor).toBe("rgb(214, 40, 40)");
            expect(get("/m").state.style.bordercolor).toBe("rgb(214, 40, 40)");
            // Not on a colored panel: the labels keep their color
            expect(get("/h").state.style.labelcolor).toBe(defaults(HSlider).labelcolor);
        });

        it("makes a bargraph of a single color", () => {
            const { get } = mountUI(group("vgroup", "G", [withMeta(vbargraph("v"), colored(red))]));
            const { coldcolor, warmcolor, hotcolor } = get("/v").state.style;
            expect([coldcolor, warmcolor, hotcolor]).toEqual(Array(3).fill("rgb(214, 40, 40)"));
        });

        it("wins over the color of its group", () => {
            const { get } = mountUI(withMeta(group("vgroup", "G", [withMeta(hslider("h"), colored(cream))]), colored(red)));
            expect(get("/h").state.style.sliderbgoncolor).toBe("rgb(244, 241, 222)");
            expect(get("/h").state.style.labelcolor).toBe(textColorOn(red));
        });
    });

    it("changes nothing without it, or when it is not a color", () => {
        [[], [{ color: "red" }], [{ color: "214 40" }]].forEach((meta) => {
            const { top, get } = mountUI(withMeta(group("vgroup", "G", [hslider("h"), knob("k"), button("b"), menu("m")]), ...meta));
            expect(top.container.style.backgroundColor).toBe("");
            expect(top.state.style.labelcolor).toBe("rgba(255, 255, 255, 0.7)");
            expect(get("/h").state.style.sliderbgoncolor).toBe(defaults(HSlider).sliderbgoncolor);
            expect(get("/h").state.style.labelcolor).toBe(defaults(HSlider).labelcolor);
            expect(get("/k").state.style.knoboncolor).toBe(defaults(Knob).knoboncolor);
            expect(get("/b").state.style.bgoncolor).toBe(defaults(Button).bgoncolor);
            expect(get("/m").state.style.bordercolor).toBe(defaults(Menu).bordercolor);
            document.body.innerHTML = "";
        });
    });

    it("reaches the group through FaustUI, which filters the UI before laying it out", () => {
        const root = document.createElement("div");
        document.body.appendChild(root);
        const faustUI = new FaustUI({ root, ui: [withMeta(group("vgroup", "G", [hslider("h")]), colored(red))] as never, listenWindowResize: false, listenWindowMessage: false });
        try {
            const top = faustUI.faustUIRoot.children[0] as Group;
            expect(top.container.style.backgroundColor).toBe("rgb(214, 40, 40)");
            expect(faustUI.componentMap["/h"][0].state.style.sliderbgoncolor).toBe(toCSSColor(shadeOf(red)));
        } finally {
            faustUI.destroy();
        }
    });
});
