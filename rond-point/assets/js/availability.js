/*
 * Availability and rents of this page: the part "rond-point" of the live list.
 *
 * The link to the list, and how it is read, stand in ../assets/js/live-list.js (one file for the whole website).
 * Prices and statuses are only changed in the Google Sheet, never here.
 *
 * loadAvailability() gives an object keyed by the `code` of data.js, or {} when there is nothing
 * (then no status and no price is shown):
 *
 *   { '2B': { status: 'available', rent: 725, costs: 65, availableFrom: '2027-02-01' } }
 *
 * status: 'available' | 'option' | 'let'   (the words are in the i18n files)
 * rent, costs: euro per month, only when the unit isn't let
 * availableFrom: only a day that is still to come
 */
window.loadAvailability = async function () {
  return window.LiveList ? window.LiveList.units('rond-point') : {};
};
