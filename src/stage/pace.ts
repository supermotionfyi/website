const HURRY = 3.5;
const lanes = [...document.querySelectorAll<HTMLElement>(':is(.lane, strong)[data-own="true"]')];
const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) target.toggleAttribute("data-on", isIntersecting);
});

const pace = (from: HTMLElement, rate: number) => {
  for (const animation of from.getAnimations({ subtree: true })) if (animation instanceof CSSAnimation) animation.updatePlaybackRate(rate);
};

for (const lane of lanes) {
  visible.observe(lane);
  const area = lane.closest<HTMLElement>(".race") ?? lane;
  area.addEventListener("pointerenter", () => pace(lane, HURRY));
  area.addEventListener("pointerleave", () => pace(lane, 1));
  area.addEventListener("focusin", () => pace(lane, HURRY));
  area.addEventListener("focusout", () => pace(lane, 1));
}

function reveal() {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const option = target?.closest<HTMLElement>("[data-for]")?.dataset.for;
  if (!target || !option) return;
  const input = target.closest("[data-choose]")?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(option)}"]`);
  if (!input || input.checked) return;
  input.checked = true;
  target.scrollIntoView();
}
const light = matchMedia("(prefers-color-scheme: light)");
const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((meta) => ({ meta, day: meta.dataset.light ?? meta.content, night: meta.dataset.dark ?? meta.content }));
function tint() {
  for (const { meta, day, night } of bars) {
    const color = light.matches ? day : night;
    meta.content = color;
    Object.assign(meta.dataset, { dark: color, light: color });
  }
}
if (document.querySelector('[data-slot="nav-bar"][data-look="sheet"]')) {
  light.addEventListener("change", tint);
  tint();
}
addEventListener("hashchange", reveal);
reveal();
