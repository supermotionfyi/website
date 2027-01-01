import { sparkbars } from "./sparkbar.ts";

const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) target.toggleAttribute("data-on", isIntersecting);
});
for (const figure of document.querySelectorAll('strong[data-own="true"]')) visible.observe(figure);
sparkbars();

const every = document.querySelector("[data-all]");
const whole = [...(every?.querySelectorAll<HTMLInputElement>("input") ?? [])];
const cards = [...document.querySelectorAll<HTMLInputElement>(".race input")];
const cardsOn = (machine: string) => cards.filter((input) => input.value === machine);

function agree() {
  for (const input of whole) input.checked = cardsOn(input.value).every((card) => card.checked);
}
function choose({ target }: Event) {
  if (!(target instanceof HTMLInputElement)) return;
  if (whole.includes(target)) for (const card of cardsOn(target.value)) card.checked = true;
  else if (cards.includes(target)) agree();
}
function reveal() {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const option = target?.dataset.pick ?? target?.closest<HTMLElement>("[data-for]")?.dataset.for;
  if (!target || !option) return;
  const input = target.closest(".race, [data-choose]")?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(option)}"]`);
  if (!input || input.checked) return;
  input.checked = true;
  agree();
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
addEventListener("change", choose);
addEventListener("pageshow", agree);
reveal();
