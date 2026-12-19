// Inter-county football teams for 2027.
// Divisions are the confirmed 2027 Allianz Football League line-ups (Irish News, Dec 2026, opening-round fixtures).
// Each division is listed in the order that reproduces the confirmed round-1 pairings with the circle method:
// [home1, home2, home3, home4, away4, away3, away2, away1].
// rep is an estimated strength from 2026 league and championship results; it is a game estimate, not an official figure.
// Provinces follow the 2026 provincial championships (Wikipedia, 2026 All-Ireland SFC).

export const COUNTIES = [
  { id: 'ANT', name: 'Antrim', short: 'ANT', prov: 'Ulster', colours: ['#f5b800', '#ffffff'], ground: 'Corrigan Park', rep: 67 },
  { id: 'ARM', name: 'Armagh', short: 'ARM', prov: 'Ulster', colours: ['#f47b20', '#ffffff'], ground: 'Athletic Grounds', rep: 84 },
  { id: 'CAR', name: 'Carlow', short: 'CAR', prov: 'Leinster', colours: ['#d0202e', '#2e8b3a'], ground: 'Cullen Park', rep: 68 },
  { id: 'CAV', name: 'Cavan', short: 'CAV', prov: 'Ulster', colours: ['#1e4fa0', '#ffffff'], ground: 'Breffni Park', rep: 75 },
  { id: 'CLA', name: 'Clare', short: 'CLA', prov: 'Munster', colours: ['#f6c200', '#1a4b9b'], ground: 'Cusack Park, Ennis', rep: 72 },
  { id: 'COR', name: 'Cork', short: 'COR', prov: 'Munster', colours: ['#d50b1e', '#ffffff'], ground: 'Páirc Uí Rinn', rep: 81 },
  { id: 'DER', name: 'Derry', short: 'DER', prov: 'Ulster', colours: ['#d4202a', '#ffffff'], ground: 'Owenbeg', rep: 79 },
  { id: 'DON', name: 'Donegal', short: 'DON', prov: 'Ulster', colours: ['#00843d', '#ffd200'], ground: 'MacCumhaill Park', rep: 87 },
  { id: 'DOW', name: 'Down', short: 'DOW', prov: 'Ulster', colours: ['#c8102e', '#111111'], ground: 'Páirc Esler', rep: 76 },
  { id: 'DUB', name: 'Dublin', short: 'DUB', prov: 'Leinster', colours: ['#6cace4', '#002855'], ground: 'Croke Park', rep: 82 },
  { id: 'FER', name: 'Fermanagh', short: 'FER', prov: 'Ulster', colours: ['#00703c', '#ffffff'], ground: 'Brewster Park', rep: 69 },
  { id: 'GAL', name: 'Galway', short: 'GAL', prov: 'Connacht', colours: ['#7a1e2e', '#ffffff'], ground: 'Pearse Stadium, Salthill', rep: 84 },
  { id: 'KER', name: 'Kerry', short: 'KER', prov: 'Munster', colours: ['#006a3a', '#f5c400'], ground: 'Austin Stack Park', rep: 88 },
  { id: 'KIL', name: 'Kildare', short: 'KIL', prov: 'Leinster', colours: ['#ffffff', '#111111'], ground: "St Conleth's Park", rep: 74 },
  { id: 'LAO', name: 'Laois', short: 'LAO', prov: 'Leinster', colours: ['#003da5', '#ffffff'], ground: "O'Moore Park", rep: 71 },
  { id: 'LEI', name: 'Leitrim', short: 'LEI', prov: 'Connacht', colours: ['#00843d', '#ffd100'], ground: 'Páirc Seán Mac Diarmada', rep: 65 },
  { id: 'LIM', name: 'Limerick', short: 'LIM', prov: 'Munster', colours: ['#00843d', '#ffffff'], ground: 'Gaelic Grounds', rep: 68 },
  { id: 'LDN', name: 'London', short: 'LDN', prov: 'Connacht', colours: ['#006b3f', '#ffffff'], ground: 'McGovern Park, Ruislip', rep: 58 },
  { id: 'LFD', name: 'Longford', short: 'LFD', prov: 'Leinster', colours: ['#0039a6', '#ffc72c'], ground: 'Pearse Park', rep: 69 },
  { id: 'LOU', name: 'Louth', short: 'LOU', prov: 'Leinster', colours: ['#d3122a', '#ffffff'], ground: 'Inniskeen', rep: 80 },
  { id: 'MAY', name: 'Mayo', short: 'MAY', prov: 'Connacht', colours: ['#007a3d', '#e03a3e'], ground: 'MacHale Park', rep: 87 },
  { id: 'MEA', name: 'Meath', short: 'MEA', prov: 'Leinster', colours: ['#00703c', '#ffc72c'], ground: 'Páirc Tailteann', rep: 80 },
  { id: 'MON', name: 'Monaghan', short: 'MON', prov: 'Ulster', colours: ['#ffffff', '#0047ab'], ground: "St Tiernach's Park, Clones", rep: 78 },
  { id: 'NY', name: 'New York', short: 'NY', prov: 'Connacht', colours: ['#0b2f6b', '#c8102e'], ground: 'Gaelic Park', rep: 58, noLeague: true },
  { id: 'OFF', name: 'Offaly', short: 'OFF', prov: 'Leinster', colours: ['#00843d', '#f7a600'], ground: "O'Connor Park", rep: 72 },
  { id: 'ROS', name: 'Roscommon', short: 'ROS', prov: 'Connacht', colours: ['#f5d300', '#0033a0'], ground: 'Dr Hyde Park', rep: 82 },
  { id: 'SLI', name: 'Sligo', short: 'SLI', prov: 'Connacht', colours: ['#111111', '#ffffff'], ground: 'Markievicz Park', rep: 71 },
  { id: 'TIP', name: 'Tipperary', short: 'TIP', prov: 'Munster', colours: ['#0a3d8f', '#ffcc00'], ground: 'Semple Stadium', rep: 67 },
  { id: 'TYR', name: 'Tyrone', short: 'TYR', prov: 'Ulster', colours: ['#c8102e', '#ffffff'], ground: 'Healy Park', rep: 80 },
  { id: 'WAT', name: 'Waterford', short: 'WAT', prov: 'Munster', colours: ['#ffffff', '#0072ce'], ground: 'Fraher Field', rep: 61 },
  { id: 'WMH', name: 'Westmeath', short: 'WMH', prov: 'Leinster', colours: ['#7a1e2e', '#ffffff'], ground: 'Cusack Park, Mullingar', rep: 77 },
  { id: 'WEX', name: 'Wexford', short: 'WEX', prov: 'Leinster', colours: ['#5c2d91', '#f2c500'], ground: 'Wexford Park', rep: 72 },
  { id: 'WIC', name: 'Wicklow', short: 'WIC', prov: 'Leinster', colours: ['#003da5', '#ffc72c'], ground: 'County Grounds, Aughrim', rep: 71 },
];

// 2027 Allianz Football League, in circle-method order (see top of file).
export const DIVISIONS_2027 = [
  ['COR', 'MAY', 'ARM', 'GAL', 'KER', 'ROS', 'DON', 'MEA'],
  ['LOU', 'CAV', 'DER', 'MON', 'WEX', 'DOW', 'TYR', 'DUB'],
  ['CLA', 'WMH', 'SLI', 'OFF', 'CAR', 'LAO', 'LFD', 'KIL'],
  ['WIC', 'WAT', 'ANT', 'LDN', 'FER', 'TIP', 'LEI', 'LIM'],
];

// Wicklow won the 2026 Tailteann Cup (beat Down, 11 July 2026), so they enter the 2027 Sam Maguire.
export const TAILTEANN_HOLDER_2026 = 'WIC';
// 2026 honours, used for the season-one history panel.
export const HONOURS_2026 = { SFC: 'MAY', NFL: 'DON', Munster: 'KER', Leinster: 'WMH', Ulster: 'ARM', Connacht: 'ROS', TC: 'WIC' };
