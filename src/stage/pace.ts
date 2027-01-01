import { sparkbars } from "./sparkbar.ts";

const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) target.toggleAttribute("data-on", isIntersecting);
});
for (const figure of document.querySelectorAll('strong[data-own="true"]')) visible.observe(figure);
sparkbars();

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
