const MODULE_ID = "wfrp4e-core-pl";
const ENCUMBRANCE_PATCH_MARK = Symbol.for(`${MODULE_ID}.encumbranceCompatibility`);
const OGRE_SPECIES_KEY = "ogre";

function owningPrototype(prototype, property) {
  for (let current = prototype; current; current = Object.getPrototypeOf(current)) {
    if (Object.prototype.hasOwnProperty.call(current, property)) return current;
  }
  return null;
}

/**
 * WFRP4e 9.x podwaja udźwig ogrów (Archiwa Imperium II: (BS + BWt) × 2), ale porównuje
 * zapisany klucz rasy ("ogre") z przetłumaczoną nazwą NAME.Ogre ("Ogr"), więc po polsku
 * warunek nigdy nie jest spełniony. Dopełniamy podwojenie, gdy system go nie wykonał.
 */
export function installEncumbranceCompatibility() {
  const prototype = owningPrototype(CONFIG.Actor?.dataModels?.character?.prototype, "computeEncumbranceMax");
  if (!prototype || prototype[ENCUMBRANCE_PATCH_MARK]) return false;

  const originalComputeEncumbranceMax = prototype.computeEncumbranceMax;
  prototype.computeEncumbranceMax = function(...args) {
    const result = originalComputeEncumbranceMax.apply(this, args);
    const species = this.details?.species?.value?.toLowerCase();
    const systemDoubled = species === game.i18n.localize("NAME.Ogre").toLowerCase();
    if (this.autoCalc?.encumbrance && species === OGRE_SPECIES_KEY && !systemDoubled) {
      this.status.encumbrance.max *= 2;
    }
    return result;
  };

  Object.defineProperty(prototype, ENCUMBRANCE_PATCH_MARK, { value: true });
  return true;
}

if (globalThis.Hooks) {
  Hooks.once("init", () => queueMicrotask(installEncumbranceCompatibility));
  Hooks.once("ready", installEncumbranceCompatibility);
}
