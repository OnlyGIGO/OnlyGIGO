// How busy the night sky over Helsinki is on a given date, from the
// International Meteor Organization's working list of visual meteor showers.
// Peak dates move by a day or so between years, which is fine for a banner.
// https://www.imo.net/resources/calendar/

const LATITUDE = 60.17;
// Sporadic meteors show up every night, about ten an hour from a dark site.
const SPORADIC = 10;

// [name, activity start, peak, activity end, radiant declination, speed km/s, peak ZHR]
const SHOWERS = [
  ['Quadrantids', '12-28', '01-04', '01-12', 49, 41, 80],
  ['Lyrids', '04-14', '04-23', '04-30', 34, 49, 18],
  ['Eta Aquariids', '04-19', '05-06', '05-28', -1, 66, 50],
  ['Southern Delta Aquariids', '07-12', '07-31', '08-23', -16, 41, 25],
  ['Alpha Capricornids', '07-03', '07-31', '08-15', -10, 23, 5],
  ['Perseids', '07-17', '08-13', '08-24', 58, 59, 110],
  ['Kappa Cygnids', '08-03', '08-17', '08-28', 59, 23, 3],
  ['Draconids', '10-06', '10-09', '10-10', 56, 20, 5],
  ['Southern Taurids', '09-20', '11-06', '11-20', 15, 27, 7],
  ['Orionids', '10-02', '10-22', '11-07', 16, 66, 20],
  ['Northern Taurids', '10-20', '11-13', '12-10', 22, 29, 5],
  ['Leonids', '11-06', '11-18', '11-30', 22, 71, 15],
  ['Geminids', '12-04', '12-14', '12-20', 33, 35, 150],
  ['Ursids', '12-17', '12-23', '12-26', 76, 33, 10],
].map(([name, start, peak, end, dec, speed, zhr]) => ({ name, start, peak, end, dec, speed, zhr }));

const DAY = 86400000;
const utc = (year, md) => Date.UTC(year, Number(md.slice(0, 2)) - 1, Number(md.slice(3, 5)));

// Days from the shower's activity window to the date: negative before the peak.
// Returns null when the shower is not active on that date.
function offset(s, t) {
  const y = new Date(t).getUTCFullYear();
  for (const year of [y - 1, y, y + 1]) {
    const peak = utc(year, s.peak);
    // The window can wrap over new year (the Quadrantids start in December).
    const start = utc(s.start > s.peak ? year - 1 : year, s.start);
    const end = utc(s.end < s.peak ? year + 1 : year, s.end);
    if (t >= start && t <= end + DAY - 1) {
      return { d: (t - peak) / DAY, rise: (peak - start) / DAY, fall: (end - peak) / DAY };
    }
  }
  return null;
}

// Rates rise and fall exponentially around the peak, and a radiant that
// stays low over Helsinki sends fewer meteors our way.
export function showerRate(s, date) {
  const t = date.getTime();
  const o = offset(s, t);
  if (!o) return 0;
  const width = Math.max(0.7, (o.d < 0 ? o.rise : o.fall) / 3);
  const altitude = Math.min(90, 90 - LATITUDE + s.dec);
  if (altitude <= 0) return 0;
  return s.zhr * Math.exp(-Math.abs(o.d) / width) * Math.sin((altitude * Math.PI) / 180);
}

export function sky(date = new Date()) {
  const rates = SHOWERS.map((s) => ({ ...s, rate: showerRate(s, date) })).sort((a, b) => b.rate - a.rate);
  const total = SPORADIC + rates.reduce((sum, s) => sum + s.rate, 0);
  const top = rates[0].rate >= 6 ? rates[0] : null;
  // Meteors in one loop of the banner: a handful on a quiet night, more than
  // twice as many around the Geminid or Perseid peak.
  const count = Math.round(5 + 13 * Math.pow(Math.min(total, 150) / 150, 0.7));
  return {
    rate: Math.round(total),
    count,
    shower: top ? { name: top.name, speed: top.speed, rate: Math.round(top.rate), share: top.rate / total } : null,
  };
}

export const showers = SHOWERS;
