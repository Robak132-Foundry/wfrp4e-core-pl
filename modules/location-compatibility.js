const MODULE_ID = "wfrp4e-core-pl";
const LOCATION_PATCH_MARK = Symbol.for(`${MODULE_ID}.locationCompatibility`);
const ANY_SUFFIX = /\s*\((?:dowoln[a-zęąóśłżźćń]*|any)\)\s*$/i;
const NEUTER = new Set(["ramię", "ucho", "oko", "kolano", "biodro"]);
const FEMININE_GENITIVE = /^(.+ u )(nogi|ręki|stopy|dłoni)$/i;
const MASCULINE = new Set(["ząb", "palec", "nadgarstek", "łokieć", "bark", "policzek", "kciuk", "paluch"]);
const SIDES = {
  l: { f: "Lewa", n: "Lewe", m: "Lewy" },
  r: { f: "Prawa", n: "Prawe", m: "Prawy" }
};
const SIDES_GENITIVE = { l: "lewej", r: "prawej" };

function owningPrototype(prototype, property) {
  for (let current = prototype; current; current = Object.getPrototypeOf(current)) {
    if (Object.prototype.hasOwnProperty.call(current, property)) return current;
  }
  return null;
}

export function sideLocation(side, location) {
  const base = String(location ?? "").replace(ANY_SUFFIX, "").trim();
  const genitive = base.match(FEMININE_GENITIVE);
  if (genitive) return `${genitive[1]}${SIDES_GENITIVE[side]} ${genitive[2]}`;
  const head = base.split(/\s+/)[0]?.toLocaleLowerCase() ?? "";
  const gender = NEUTER.has(head) ? "n" : MASCULINE.has(head) ? "m" : "f";
  return `${SIDES[side][gender]} ${base}`.trim();
}

export function installLocationCompatibility() {
  const prototype = owningPrototype(CONFIG.Item?.dataModels?.critical?.prototype, "promptLocation");
  if (!prototype || prototype[LOCATION_PATCH_MARK]) return false;

  const originalPromptLocation = prototype.promptLocation;
  prototype.promptLocation = async function(...args) {
    if (game.i18n?.lang !== "pl") return originalPromptLocation.apply(this, args);

    const value = this.location.value;
    const location = await foundry.applications.api.DialogV2.wait({
      window: { title: game.i18n.localize("Location") },
      content: "<p>Wybierz lokację</p>",
      buttons: [
        { action: "left", label: sideLocation("l", value), callback: () => "l" },
        { action: "right", label: sideLocation("r", value), callback: () => "r" }
      ]
    });

    const displayLocation = location === "l" || location === "r" ? sideLocation(location, value) : value;
    this.parent.updateSource({ "system.location": { key: location + value, value: displayLocation } });
  };

  Object.defineProperty(prototype, LOCATION_PATCH_MARK, { value: true });
  return true;
}

if (globalThis.Hooks) {
  Hooks.once("init", () => queueMicrotask(installLocationCompatibility));
  Hooks.once("ready", installLocationCompatibility);
}
