// 2026 PwC GAA/GPA football All-Stars (pwc.ie, Nov 2026). Winners get a bigger rating lift than nominees.
// Matched to panel players by county, first initial and surname. The lifts are game estimates.
export const ALLSTARS_2026 = [
  ['KER', 'Shane Murphy'], ['MAY', 'Sam Callinan'], ['KER', 'Jason Foley'], ['MAY', 'Enda Hession'], ['WMH', 'Ronan Wallace'],
  ['LOU', 'Dara McDonnell'], ['ARM', 'Jarlath Óg Burns'], ['TYR', 'Conn Kilpatrick'], ['MAY', 'Jack Carney'], ['DUB', 'Niall Scully'],
  ['MAY', "Ryan O'Donoghue"], ['MON', "Stephen O'Hanlon"], ['MAY', 'Darragh Beirne'], ['KER', 'David Clifford'], ['MAY', 'Kobe McDonald'],
];
export const NOMINEES_2026 = [
  ['MON', 'Rory Beggan'], ['MAY', 'Jack Livingstone'], ['MAY', 'Jack Coyne'], ['MAY', 'David McBrien'], ['MAY', 'Donnacha McHugh'],
  ['KER', 'Michael Breen'], ['ARM', 'Tiernan Kelly'], ['LOU', 'Craig Lennon'], ['WMH', 'Matthew Whittaker'], ['DUB', 'David Byrne'],
  ['DUB', 'Charlie McMorrow'], ['COR', 'Tommy Walsh'], ['TYR', 'Niall Devlin'], ['MON', 'Dylan Byrne'], ['KER', "Mark O'Shea"],
  ['GAL', 'John Maher'], ['DON', 'Michael Langan'], ['MAY', 'Jordan Flynn'], ['KER', 'Paudie Clifford'], ['KER', 'Dylan Geaney'],
  ['DUB', "Con O'Callaghan"], ['ROS', 'Darragh Heneghan'], ['ROS', 'Diarmuid Murtagh'], ['WMH', 'Sam McCartan'], ['WMH', 'Brandon Kelly'],
  ['COR', 'Steven Sherlock'], ['LOU', 'Ciarán Downey'], ['ARM', 'Oisín Conaty'], ['GAL', 'Robert Finnerty'],
];
// Footballer of the Year 2026: Ryan O'Donoghue (Irish News / Irish Examiner, Nov 2026); fellow nominees David Clifford and Jack Carney.
export const FOTY_2026 = [['MAY', "Ryan O'Donoghue", 3], ['KER', 'David Clifford', 2], ['MAY', 'Jack Carney', 2]];
const key = (cty, n) => { const w = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\./g, '').trim().split(/\s+/); return `${cty}|${w[0][0]}|${w.slice(1).join(' ')}`.toLowerCase(); };
const MAP = new Map([...NOMINEES_2026.map(([c, n]) => [key(c, n), 3]), ...ALLSTARS_2026.map(([c, n]) => [key(c, n), 7])]);
const EXTRA = new Map(FOTY_2026.map(([c, n, v]) => [key(c, n), v]));

// 2026 PwC GAA/GPA hurling All-Stars (pwc.ie, 2026). Hurler of the Year: Gearóid Hegarty; Young Hurler: Jason Rabbitte.
export const HALLSTARS_2026 = [
  ['LIM', 'Nickie Quaid'], ['COR', "Niall O'Leary"], ['GAL', 'Darren Morrissey'], ['LIM', 'Barry Nash'], ['LIM', 'Diarmaid Byrnes'],
  ['LIM', "William O'Donoghue"], ['LIM', 'Kyle Hayes'], ['LIM', 'Adam English'], ['GAL', 'Tom Monaghan'], ['LIM', 'Gearoid Hegarty'],
  ['LIM', "Aidan O'Connor"], ['LIM', "Cathal O'Neill"], ['GAL', 'Jason Rabbitte'], ['CLA', 'Peter Duggan'], ['COR', 'Brian Hayes'],
];
const HMAP = new Map([...HALLSTARS_2026.map(([c, n]) => [key(c, n), 7]), [key('LIM', 'Gearoid Hegarty'), 10], [key('GAL', 'Jason Rabbitte'), 8]]);
// sport defaults to football; gen.js passes CONFIG.sport.
export const starLift = (cty, n, sport = 'football') => sport === 'hurling' ? (HMAP.get(key(cty, n)) || 0)
  : (MAP.get(key(cty, n)) || 0) + (EXTRA.get(key(cty, n)) || 0);
