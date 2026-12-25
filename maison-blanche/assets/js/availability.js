/*
 * ===================== CRM HOOK: availability and rents =====================
 * This is the ONE place where availability and rents enter the site.
 * Nothing about availability or rent is shown anywhere until this returns data.
 *
 * When the CRM is ready, make loadAvailability() return an object keyed by
 * apartment name (exactly as `code` in assets/js/data.js), for example:
 *
 *   {
 *     '1.01': { status: 'available', rent: 950, availableFrom: '2027-03-01' },
 *     '1.04': { status: 'let' },
 *     'GV': { status: 'option' }
 *   }
 *
 * status: 'available' | 'option' | 'let'   (labels live in the i18n files)
 * rent:   monthly rent in euro, a number (optional)
 * availableFrom: ISO date (optional)
 *
 * Typical CRM version:
 *
 *   window.loadAvailability = async function () {
 *     const res = await fetch('https://your-crm.example/api/maison-blanche/units');
 *     if (!res.ok) return {};
 *     return res.json();
 *   };
 * ============================================================================
 */
window.loadAvailability = async function () {
  return {};
};
