// Inter-county hurling teams for 2027 (stage c).
// League: 2027 Allianz Hurling League, five divisions of seven in 2026 (Wikipedia, 2026 National Hurling League: top two in
// 1B, 2 and 3 promoted, bottom two in 1A, 1B and 2 relegated). 2027 line-ups follow from those results: Clare (1B winners)
// and Dublin (1B runners-up) up; Waterford (wlrfm.com, Irish Examiner, Mar 2026) and Offaly (Midlands 103) down.
// Division 1A is listed so the circle method reproduces Kilkenny's confirmed 2027 fixture order (Kilkenny GAA, Nov 2026):
// Limerick (h), Cork (a), Dublin (a), bye, Galway (h), Tipperary (h), Clare (a). Other pairings are game estimates.
// Divisions 2 and 3 are in the game so the Joe McDonagh sides have a league; the game models divisions 1A to 3 only.
// Championship (2026 format, Wikipedia 2026 All-Ireland SHC; Joe McDonagh semi-final added from 2027):
//   Munster SHC: Clare, Cork, Limerick, Tipperary, Waterford.
//   Leinster SHC: Dublin, Galway, Kilkenny, Offaly, Wexford, Laois (Laois won the 2026 Joe McDonagh Cup; Kildare relegated).
//   Joe McDonagh Cup: Antrim, Carlow, Down, Westmeath, Kildare, Derry (Derry won the 2026 Christy Ring Cup; London relegated).
// rep is an estimated strength from 2026 results; it is a game estimate, not an official figure.

export const HURLING_TEAMS = [
  { id: 'LIM', name: 'Limerick', prov: 'Munster', ground: 'TUS Gaelic Grounds', rep: 89 },
  { id: 'COR', name: 'Cork', prov: 'Munster', ground: 'Páirc Uí Chaoimh', rep: 87 },
  { id: 'TIP', name: 'Tipperary', prov: 'Munster', ground: 'Semple Stadium', rep: 84 },
  { id: 'CLA', name: 'Clare', prov: 'Munster', ground: 'Cusack Park, Ennis', rep: 84 },
  { id: 'WAT', name: 'Waterford', prov: 'Munster', ground: 'Walsh Park', rep: 81 },
  { id: 'GAL', name: 'Galway', prov: 'Leinster', ground: 'Pearse Stadium, Salthill', rep: 86 },
  { id: 'KLK', name: 'Kilkenny', short: 'KIK', prov: 'Leinster', colours: ['#111111', '#f6a800'], ground: 'Nowlan Park', rep: 84 },
  { id: 'DUB', name: 'Dublin', prov: 'Leinster', ground: 'Parnell Park', rep: 84 },
  { id: 'WEX', name: 'Wexford', prov: 'Leinster', ground: 'Wexford Park', rep: 79 },
  { id: 'OFF', name: 'Offaly', prov: 'Leinster', ground: "O'Connor Park", rep: 78 },
  { id: 'LAO', name: 'Laois', prov: 'Leinster', ground: "O'Moore Park", rep: 74 },
  { id: 'KIL', name: 'Kildare', prov: 'JMD', ground: "St Conleth's Park", rep: 72 },
  { id: 'ANT', name: 'Antrim', prov: 'JMD', ground: 'Corrigan Park', rep: 73 },
  { id: 'CAR', name: 'Carlow', prov: 'JMD', ground: 'Cullen Park', rep: 72 },
  { id: 'DOW', name: 'Down', prov: 'JMD', ground: 'McKenna Park, Ballycran', rep: 70 },
  { id: 'WMH', name: 'Westmeath', prov: 'JMD', ground: 'Cusack Park, Mullingar', rep: 70 },
  { id: 'DER', name: 'Derry', prov: 'JMD', ground: 'Owenbeg', rep: 68 },
  // League only in the game (they play in the Christy Ring, Nicky Rackard or Lory Meagher cups, which are not modelled).
  { id: 'KER', name: 'Kerry', prov: null, ground: 'Austin Stack Park', rep: 69 },
  { id: 'MEA', name: 'Meath', prov: null, ground: 'Páirc Tailteann', rep: 64 },
  { id: 'LDN', name: 'London', prov: null, ground: 'McGovern Park, Ruislip', rep: 62 },
  { id: 'WIC', name: 'Wicklow', prov: null, ground: 'County Grounds, Aughrim', rep: 61 },
  { id: 'DON', name: 'Donegal', prov: null, ground: "O'Donnell Park", rep: 59 },
  { id: 'ROS', name: 'Roscommon', prov: null, ground: 'Dr Hyde Park', rep: 56 },
  { id: 'TYR', name: 'Tyrone', prov: null, ground: 'Healy Park', rep: 56 },
  { id: 'MAY', name: 'Mayo', prov: null, ground: 'MacHale Park', rep: 57 },
  { id: 'LOU', name: 'Louth', prov: null, ground: 'Inniskeen', rep: 53 },
  { id: 'SLI', name: 'Sligo', prov: null, ground: 'Markievicz Park', rep: 54 },
  { id: 'LFD', name: 'Longford', prov: null, ground: 'Pearse Park', rep: 52 },
];

export const HDIVISIONS_2027 = [
  ['KLK', 'CLA', 'TIP', 'GAL', 'DUB', 'COR', 'LIM'],
  ['WEX', 'KIL', 'ANT', 'WAT', 'OFF', 'LAO', 'KER'],
  ['WMH', 'MEA', 'LDN', 'WIC', 'DON', 'CAR', 'DOW'],
  ['ROS', 'TYR', 'LOU', 'SLI', 'LFD', 'DER', 'MAY'],
];

// 2026 honours: Limerick 1-29 Galway 1-18 in the All-Ireland final (Hogan Stand, 19 Jul 2026); Limerick beat Cork in the
// league final; Limerick Munster and Galway Leinster champions; Laois won the Joe McDonagh Cup (Irish Times, 6 Jun 2026).
export const HHONOURS_2026 = { SFC: 'LIM', NFL: 'LIM', Munster: 'LIM', Leinster: 'GAL', TC: 'LAO' };
