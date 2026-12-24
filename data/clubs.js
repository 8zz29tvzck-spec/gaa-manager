// Real football clubs in each county, strongest record first. Used by the player's career (pro.js) for club football.
// Source: each county's Senior Football Championship page and "List of Gaelic games clubs in Ireland" on Wikipedia (read 24 Dec 2026).
// The order follows county finals reached since 1996, with the last ten years counting more. Club players in the game are invented.
export const CLUBS = {
  ANT: ["Erin's Own, Cargin", "St Gall's", 'Lámh Dhearg', 'Creggan Kickhams', "St Brigid's", "St John's", "O'Donovan Rossa", "Dunloy Cuchullain's", 'Naomh Mhuire, Aghagallon', "St Mary's, Ahoghill", 'Gort na Móna', 'Tír na nÓg'],
  ARM: ['Crossmaglen Rangers', 'Maghery', 'Clann Éireann', 'Clan na Gael', 'Armagh Harps', 'Ballymacnab', "St Patrick's, Cullyhanna", 'Pearse Óg', 'Madden Raparees', 'Dromintee', 'Granemore', "Killeavy St Moninna's"],
  CAR: ['Rathvilly', 'Éire Óg', 'Palatine', 'Old Leighlin', "O'Hanrahans", 'Bagenalstown Gaels', 'Mount Leinster Rangers', 'Kildavin/Clonegal', 'Naomh Eoin', 'Tinryland', 'Ballinabranna', 'Fenagh'],
  CAV: ['Gowna', 'Cavan Gaels', 'Kingscourt Stars', 'Castlerahan', 'Crosserlough', 'Ramor United', 'Mullahoran', 'Cornafean', 'Killygarry', 'Denn', 'Ballinagh', 'Ballyhaise'],
  CLA: ['Kilmurry Ibrickane', 'Éire Óg, Ennis', "St Joseph's, Miltown Malbay", 'Cratloe', 'Doonbeg', 'Ennistymon', 'Cooraclare', "St Senan's, Kilkee", "St Breckan's, Lisdoonvarna", 'Clondegad', 'Kilrush Shamrocks', 'Kilmihil'],
  COR: ['Nemo Rangers', "St Finbarr's", 'Castlehaven', 'Ballincollig', 'Carbery Rangers', 'Clonakilty', 'Ilen Rovers', 'Bishopstown', 'Carrigaline', 'Douglas', 'Valley Rovers', 'Newcestown'],
  DER: ['Slaughtneil', 'Glen', 'Magherafelt', 'Bellaghy', 'An Lúb', 'Newbridge', 'Eoghan Rua, Coleraine', 'Ballinascreen', 'Lavey', 'Dungiven', 'Glenullin', 'Kilrea'],
  DON: ["St Eunan's", 'Gaoth Dobhair', 'Cill Chartha', 'Glenswilly', 'Naomh Conaill', 'An Clochán Liath', 'Na Cealla Beaga', 'Aodh Ruadh', 'Naomh Columba', 'Ard an Rátha', 'Four Masters', "St Michael's"],
  DOW: ['Kilcoo', 'Burren', 'Clonduff', 'Mayobridge', 'Warrenpoint', 'Carryduff', 'Bryansford', 'Castlewellan', "St Bronagh's, Rostrevor", 'Liatroim Fontenoys', 'Loughinisland', 'Longstone'],
  DUB: ["Ballyboden St Enda's", 'Na Fianna', "St Vincent's", 'Cuala', 'Castleknock', 'Ballymun Kickhams', 'Kilmacud Crokes', "St Jude's", 'Thomas Davis', "St Brigid's", 'Whitehall Colmcille', 'Skerries Harps'],
  FER: ['Derrygonnelly Harps', 'Erne Gaels, Belleek', 'Enniskillen Gaels', 'Roslea Shamrocks', "Ederney St Joseph's", 'Teemore Shamrocks', "Devenish St Mary's", "St Patrick's, Donagh", 'Newtownbutler', 'Tempo Maguires', 'Lisnaskea Emmetts', 'Belnaleck'],
  GAL: ['Corofin', 'Moycullen', 'Salthill-Knocknacarra', 'Mountbellew-Moylough', 'Killererin', 'Tuam Stars', 'Dunmore MacHales', 'Caltra', 'Claregalway', 'Oughterard', 'Oranmore-Maree', 'Annaghdown'],
  KER: ['Dr Crokes', 'Austin Stacks', 'Dingle', 'Kenmare Shamrocks', 'An Ghaeltacht', "Kerins O'Rahilly's", 'Killarney Legion', 'Laune Rangers', 'Rathmore', 'Templenoe', 'Fossa', 'Na Gaeil'],
  KIL: ['Sarsfields', 'Moorefield', 'Naas', 'Athy', 'Celbridge', 'Clane', 'Round Towers', 'Allenwood', "St Laurence's", 'Maynooth', 'Carbury', 'Johnstownbridge'],
  LAO: ['Portlaoise', 'Portarlington', 'Stradbally', "St Joseph's", "O'Dempsey's", 'Courtwood', 'Arles–Kilcruise', 'Emo', 'Graiguecullen', 'Arles–Killeen', 'Ballylinan', 'Killeshin'],
  LEI: ['Mohill', 'Glencar–Manorhamilton', "Ballinamore Seán O'Heslin's", "St Mary's, Kiltoghert", 'Melvin Gaels', 'Aughawillan', 'Annaduff', 'Allen Gaels', 'Kiltubrid', 'Gortletteragh', 'Leitrim Gaels', 'Bornacoola'],
  LIM: ['Adare', 'Newcastle West', 'Dromcollogher-Broadford', 'Ballylanders', 'Monaleen', "Mungret St Paul's", 'Kildimo-Pallaskenry', 'Commercials', 'Oola', "St Senan's", "St Kieran's", 'Galbally'],
  LDN: ['Tír Chonaill Gaels', 'Fulham Irish', "St Kiernan's", 'Neasden Gaels', 'Kingdom Kerry Gaels', "St Brendan's", 'Round Towers', 'North London Shamrocks'],
  LFD: ["Mullinalaghta St Columba's", 'Abbeylara', 'Clonguish', 'Colmcille', 'Longford Slashers', 'Killoe Young Emmets', 'Dromard', 'Carrickedmond', 'Mostrim', 'Ballymahon', "St Mary's, Granard", 'Rathcline'],
  LOU: ['Newtown Blues', "St Mary's", "St Patrick's", "Seán O'Mahony's", 'Mattock Rangers', "St Mochta's", "St Joseph's", 'Dundalk Gaels', 'Dreadnots', 'Clan na Gael', 'Kilkerley Emmets', "St Bride's"],
  MAY: ['Ballina Stephenites', 'Knockmore', 'Castlebar Mitchels', 'Ballintubber', 'Breaffy', 'Westport', 'Ballaghaderreen', 'Belmullet', 'Shrule-Glencorrib', 'Burrishoole', 'Kiltimagh', 'Garrymore'],
  MEA: ['Summerhill', 'Ratoath', 'Wolfe Tones', "Navan O'Mahonys", 'Dunshaughlin', 'Simonstown Gaels', 'Donaghmore/Ashbourne', "St Peter's, Dunboyne", 'Na Fianna', 'Trim', 'Seneschalstown', 'Skryne'],
  MON: ['Scotstown', "Clontibret O'Neills", 'Ballybay Pearse Brothers', 'Truagh Gaels', 'Magheracloone Mitchells', 'Castleblayney Faughs', 'Inniskeen Grattans', 'Carrickmacross Emmets', 'Monaghan Harps', 'Donaghmoyne', "Latton O'Rahilly's", "Doohamlet O'Neills"],
  OFF: ['Rhode', 'Tullamore', 'Ferbane', 'Edenderry', 'Clara', 'Shamrocks', 'Shannonbridge', 'Gracefield', 'Durrow', 'Cappincur', 'Bracknagh', 'Walsh Island'],
  ROS: ['Padraig Pearses', "St Brigid's", 'Clann na nGael', 'Roscommon Gaels', 'Boyle', "Castlerea St Kevin's", 'Strokestown', "St Faithleach's", 'Elphin', 'Western Gaels', 'Michael Glaveys', 'Fuerty'],
  SLI: ['Tourlestrane', 'Coolera/Strandhill', "St Mary's", 'Tubbercurry', 'Eastern Harps', 'Curry', 'Shamrock Gaels', 'Naomh Molaise Gaels', 'Bunninadden', 'Drumcliffe–Rosses Point', 'Easkey', 'Ballymote'],
  TIP: ['Loughmore-Castleiney', 'Moyle Rovers', "JK Bracken's", 'Upperchurch-Drombane', 'Aherlow', 'Éire Óg Annacarty', 'Ardfinnan', 'Arravale Rovers', 'Cahir', 'Killenaule', 'Moyne-Templetuohy', 'Kilsheelan-Kilcash'],
  TYR: ['Errigal Ciarán', "Trillick St Macartan's", 'An Charraig Mhór', "Killyclogher St Mary's", 'Coalisland Fianna', "Dromore St Dympna's", "Omagh St Enda's", 'Dungannon Thomas Clarkes', "Edendork St Malachy's", "Clonoe O'Rahilly's", 'Loch Mhic Ruairí', "Ardboe O'Donovan Rossa"],
  WAT: ['The Nire', 'Rathgormack', 'Ballinacourty', 'Stradbally', 'Kilrossanty', "St Saviour's", 'Ardmore', 'Tramore', 'Gaultier', 'Brickey Rangers', 'Kilmacthomas', 'Dungarvan'],
  WMH: ["St Loman's", 'The Downs', 'Garrycastle', 'Tyrrellspass', 'Athlone', 'Mullingar Shamrocks', 'Castledaly', 'Tubberclair', 'Rosemount', 'Coralstown-Kinnegad', 'Moate All Whites', 'Shandonagh'],
  WEX: ['Castletown Liam Mellows', "Gusserane O'Rahilly's", 'Shelmaliers', 'Kilanerin–Ballyfad', "St Martin's", 'Starlights', "St Anne's, Rathangan", 'Horeswood', 'Glynn-Barntown', 'St Mogues, Fethard', 'Duffry Rovers', 'Clongeen'],
  WIC: ['Rathnew', 'Baltinglass', "St Patrick's", 'Blessington', 'Tinahely', 'An Tóchar', 'Carnew Emmets', 'Kiltegan', 'Bray Emmets', 'Hollywood', 'Dunlavin', 'Avondale'],
};
// Third-level colleges in the 2026 Sigerson Cup (draw, Hogan Stand): [name, short, strength, where it is]
export const COLLEGES = [['DCU Dóchas Éireann', 'DCU', 5, 'Dublin'], ['UCD', 'UCD', 3, 'Dublin'], ['TU Dublin', 'TUD', 1, 'Dublin'], ['Maynooth University', 'MU', 2, 'Maynooth'], ['University of Galway', 'UG', 3, 'Galway'], ['ATU Galway', 'ATU', 0, 'Galway'], ['ATU Sligo', 'SLIG', 0, 'Sligo'], ['UCC', 'UCC', 4, 'Cork'], ['MTU Cork', 'MTUC', 1, 'Cork'], ['MTU Kerry', 'MTUK', 0, 'Tralee'], ['UL', 'UL', 2, 'Limerick'], ['TUS Midwest', 'TUS', 0, 'Limerick'], ["Queen's University Belfast", 'QUB', 3, 'Belfast'], ['Ulster University', 'UU', 4, 'Belfast'], ["St Mary's, Belfast", 'STM', 3, 'Belfast'], ['DkIT', 'DKIT', 0, 'Dundalk']];
