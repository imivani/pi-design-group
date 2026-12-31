// Selected work from the practice profile and the supplied project records.
// Year identifies a record, not completion. Commissions without a verified
// landscape image remain text entries. The two Summit pages share one record.
type Experience = {year:number; name:string; categories:string[]; project?:string; companion?:string; note?:string};
export const experience:Experience[] = [
  { year:2026, name:'Bassano Plaza', categories:['Commercial'], project:'bassano-plaza' },
  { year:2026, name:'Timber Peak Suites', categories:['Hospitality'], project:'william-street' },
  { year:2026, name:'Exchange at Stonegate', categories:['Industrial'], project:'berkland-exchange' },
  { year:2026, name:'Cave Avenue', categories:['Multifamily'], project:'cave-avenue' },
  { year:2025, name:'Monocle at Mahogany', categories:['Multifamily'], project:'monocle-mahogany' },
  { year:2025, name:'Colliery Parc', categories:['Multifamily'], project:'colliery-parc' },
  { year:2025, name:'Pine & Peaks East', categories:['Multifamily'], project:'pine-and-peaks' },
  { year:2025, name:'Seton Daycare', categories:['Commercial'], project:'seton-daycare' },
  { year:2025, name:'Silverton Multifamily', categories:['Multifamily'] },
  { year:2024, name:'Brookside Lane', categories:['Hospitality'], project:'brookside-lane' },
  { year:2024, name:'Zen Belmont', categories:['Multifamily'], project:'zen-belmont' },
  { year:2024, name:'The Vintage at Upper Greenwich', categories:['Multifamily'], project:'the-vintage' },
  { year:2024, name:'Grand Touring Auto', categories:['Commercial'], project:'grand-touring' },
  { year:2024, name:'Seton Sanitary Lift Station', categories:['Infrastructure'], note:'Landscape site design for a municipal utility in southeast Calgary.' },
  { year:2023, name:'Nortera Foods', categories:['Industrial'], project:'nortera-westco' },
  { year:2023, name:'Summit 77', categories:['Multifamily'], project:'summit-77-rowhomes', companion:'summit-77-apartments' },
  { year:2023, name:'Zen Crimson Ridge', categories:['Multifamily'], project:'crimson-ridge-zen' },
  { year:2023, name:'Zen Mahogany', categories:['Multifamily','Institutional'], project:'zen-mahogany' },
  { year:2023, name:'First Assembly South Calgary Campus', categories:['Institutional'] },
  { year:2022, name:'Sora Sanitary Lift Station', categories:['Infrastructure'], project:'sora-lift-station' },
  { year:2022, name:'RONA Replacement Warehouse', categories:['Industrial'], project:'rona' },
  { year:2021, name:'Celebration at Mahogany', categories:['Multifamily'], project:'mahogany-townhomes' },
  { year:2021, name:'Seton Crossing', categories:['Commercial'], project:'seton-crossing' },
  { year:2021, name:'D’Arcy', categories:['Multifamily'], project:'darcy' },
  { year:2019, name:'Crestmont West', categories:['Multifamily'], project:'crestmont-west' },
  { year:2019, name:'Central (Skyview II)', categories:['Multifamily'], project:'central' },
  { year:2016, name:'Redstone Townhouses', categories:['Multifamily'], project:'redstone' },
];
export const leadership = [
  {name:'Peter Imshenetskyy', credentials:'M.Arch', role:'Principal', bio:'Peter leads design and coordinates the work with clients and architects. He has worked in Calgary since 2004, drawing on his background in architecture to connect buildings with the spaces around them.'},
  {name:'Terry Klassen', credentials:'AALA · MBCSLA · RPP · MCIP · CSLA', role:'Landscape Architecture and Planning', bio:'Terry brings more than 40 years of landscape architecture experience across Western Canada. His work spans site design, planning and coordination with municipal reviewers.'},
];
export const responsibilities = [
 ['Site Analysis + Concept Development','Understanding the site and establishing a clear landscape direction.'],
 ['Landscape Design + Detailing','Developing the spatial layout and details that connect the design to its construction.'],
 ['Planting + Material Selection','Bringing planting, hardscape and site materials together as one landscape.'],
 ['Construction Documentation','Preparing the drawings and details needed to communicate the landscape design.'],
 ['Municipal Approvals + Coordination','Coordinating landscape requirements with municipalities and the wider project team.'],
 ['Consultant Coordination','Working alongside architects, engineers and other project consultants.'],
 ['Construction Administration','Supporting the construction stage where included in the project scope.'],
];
export const principles = [
 ['Personal involvement','Direct contact with senior design leadership, from the first conversation onwards.'],
 ['Built to coordinate','Clients, architects, engineers and municipalities connected around one landscape.'],
 ['Technical depth','Technical resources scale with the project, supporting quality and dependable delivery.'],
 ['Designed to perform','Functionality, constructability and long-term performance considered together.'],
] as const;
// Project stages on Our Approach, each with its share of the responsibilities above.
// Summaries restate those responsibilities; they add no new claims.
export const stages = [
 { title:'Site Planning', label:'Concept', items:responsibilities.slice(0,2),
   summary:'We look at where people arrive, how they reach each door and where they might stop along the way. At D’Arcy, the landscape plan ties the front gardens to the public sidewalk.' },
 { title:'Planting & Materials', label:'Design', items:responsibilities.slice(2,4),
   summary:'We set out the planting, paving and edges in construction drawings. At D’Arcy, low perennials meet the sidewalk, with taller grasses behind them.' },
 { title:'Coordination & Site Support', label:'Delivery', items:responsibilities.slice(4),
   summary:'We coordinate the landscape drawings with the architect, engineers and municipal reviewers. Where the scope includes construction support, we also help the team resolve details on site.' },
];
