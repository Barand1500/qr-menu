export type { AddonProductId, AddonCategory, AddonProductDef } from './types.js';
export { ADDON_PRODUCTS } from './catalog.js';
export {
  loadAddonConfig,
  getExpectedCode,
  validateUnlockCode,
  getOwnedAddons,
  getDisabledAddons,
  ownsAddon,
  isAddonActive,
  setAddonEnabled,
  unlockAddon,
  resetOwnedAddons,
} from './ownership.js';
