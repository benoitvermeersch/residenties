/*
 * Availability and rents of this page: the part "lago-maggiore" of the live list.
 *
 * The link to the list, and how it is read, stand in ../assets/js/live-list.js (one file for the whole website).
 * Prices and statuses are only changed in the Google Sheet, never here.
 *
 * loadAvailability() gives an object keyed by the `code` of data.js, or {} when there is nothing
 * (then no status and no price is shown):
 *
 *   { '17/GV01': { status: 'available', rent: 725, costs: 65, availableFrom: '2027-02-01' } }
 *
 * status: 'available' | 'option' | 'let'   (the words are in the i18n files)
 * rent, costs: euro per month, only when the unit isn't let
 * availableFrom: only a day that is still to come
 */
window.loadAvailability = async function () {
  return window.LiveList ? window.LiveList.units('lago-maggiore') : {};
};

// The price of parking for the renting section: { underground | covered | outside: { rent, free } }, or {}.
window.loadParking = async function () {
  return window.LiveList ? window.LiveList.parking('lago-maggiore') : {};
};

// The underground parking spaces one by one: { P20: { status, rent, availableFrom, green } }, or {}.
window.loadSpots = async function () {
  return window.LiveList && window.LiveList.spots ? window.LiveList.spots('lago-maggiore') : {};
};
