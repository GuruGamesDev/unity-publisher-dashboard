/**
 * Unity Publisher Dashboard - demo data generator (optional, NOT part of the template).
 *
 * Fills an EMPTY copy of the template with fictional, randomly generated data and rebuilds the
 * dashboard, so you can take screenshots without exposing your real sales.
 *
 * Usage:
 *   1. Make a NEW copy of the template sheet (never use your real sheet).
 *   2. Extensions > Apps Script > "+" > Script, name it DemoData, paste this file, save.
 *   3. Select the function `generateDemoData` and click Run.
 *
 * It refuses to run if the `data` sheet already contains rows. Every package name starts with "Demo".
 * Requires Code.gs in the same project (uses its constants and buildDashboard()).
 */

const DEMO_START = '2024-01-01';
const DEMO_SEED = 42; // change it to get a different (but repeatable) data set

// id, name, price ($), launch date, base daily visits, visit→sale conversion
const DEMO_PACKAGES = [
  [900001, 'Demo · Low Poly Props', 19.99, '2024-01-01', 90, 0.012],
  [900002, 'Demo · Stylized Water', 34.99, '2024-03-15', 70, 0.010],
  [900003, 'Demo · Mobile FX Pack', 14.99, '2024-09-01', 60, 0.015],
  [900004, 'Demo · UI Toolkit Pro', 49.99, '2025-04-10', 50, 0.008],
  [900005, 'Demo · Free Starter Kit', 0, '2024-06-01', 110, 0],
];

// Store-wide sales: [start month-day, end month-day] -> more visits, more conversions, half price
const DEMO_STORE_SALES = [['03-10', '03-24'], ['11-20', '12-04']];

function generateDemoData() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ensureDataSheet(ss);
  if (sheet.getLastRow() > 1) {
    SpreadsheetApp.getUi().alert('The "data" sheet already has rows: run this only in an empty copy of the template.');
    return;
  }
  const rnd = demoRandom(DEMO_SEED);
  const end = Utilities.formatDate(new Date(Date.now() - 86400000), 'Etc/UTC', 'yyyy-MM-dd');
  const rows = [];
  for (let serial = isoToSerial(DEMO_START); serial <= isoToSerial(end); serial++) {
    const iso = serialToIso(serial);
    const weekday = new Date(iso + 'T00:00:00Z').getUTCDay();
    const weekFactor = weekday === 0 || weekday === 6 ? 0.8 : 1.05;
    const onSale = DEMO_STORE_SALES.some(([a, b]) => iso.slice(5) >= a && iso.slice(5) <= b);
    DEMO_PACKAGES.forEach(([id, name, price, launch, baseVisits, conv]) => {
      if (iso < launch) return;
      const age = serial - isoToSerial(launch);
      const launchBoost = age < 30 ? 2.5 - age / 20 : 1;
      const growth = 1 + Math.min(age, 730) / 1460;
      const visits = demoPoisson(rnd, baseVisits * weekFactor * launchBoost * growth * (onSale ? 2 : 1) * (0.8 + 0.4 * rnd()));
      const unitPrice = onSale ? Math.round(price * 50) / 100 : price;
      const sales = price ? demoPoisson(rnd, visits * conv * (onSale ? 2.5 : 1)) : 0;
      const refunds = sales && rnd() < 0.03 ? 1 : 0;
      const gross = Math.round((sales - refunds) * unitPrice * 100) / 100;
      const revenue = Math.round(gross * 70) / 100;
      const free = price ? 0 : demoPoisson(rnd, visits * 0.25);
      const row = [iso, String(id), name,
        sales, revenue, gross, visits,
        price ? demoPoisson(rnd, sales * 1.3) : demoPoisson(rnd, free * 1.2), // downloads
        demoPoisson(rnd, visits * 0.02), // wishlisted
        refunds,
        demoPoisson(rnd, visits * 0.03), // carted
        demoPoisson(rnd, visits * 0.1), // quick_looks
        0, // chargebacks
        free];
      if (!isAllZero(row)) rows.push(row);
    });
  }
  rows.sort(compareRows);
  writeDataRows(sheet, rows, 0);
  SpreadsheetApp.flush();
  buildDashboard();
}

/** Deterministic PRNG (mulberry32), so the same seed always gives the same screenshots. */
function demoRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Poisson sample: Knuth for small means, normal approximation above 30. */
function demoPoisson(rnd, mean) {
  if (mean <= 0) return 0;
  if (mean > 30) {
    const z = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    return Math.max(0, Math.round(mean + z * Math.sqrt(mean)));
  }
  const l = Math.exp(-mean);
  let k = 0, p = 1;
  do { k++; p *= rnd(); } while (p > l);
  return k - 1;
}
