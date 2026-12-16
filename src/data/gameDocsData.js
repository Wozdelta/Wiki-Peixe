// Dados reais extraídos diretamente do projeto Roblox Studio ("Jogo pesca" / Pesca RNG)
// PlaceId: 96837797991700 | UniverseId: 10784224178
// Estes valores são o padrão: ao abrir o site, src/data/siteStore.js substitui o conteúdo
// destes arrays pelos dados salvos no Supabase (tabelas wiki_*), mantendo as mesmas referências.
import catalogAreas from '../../shared/catalog.json';

export const PROJECT_STATS = {
    name: 'Pesca RNG',
    studioName: 'Jogo pesca',
    placeId: '96837797991700',
    universeId: '10784224178',
    dataStoreName: 'PescaRNG_PlayerData_v1',
    scripts: 15,
    localScripts: 45,
    moduleScripts: 89,
    remoteEvents: 18,
    remoteFunctions: 4,
    rods: 21,
    baits: 26,
    dumbbells: 80,
    activeFishSpecies: 5,
    plannedWikiFish: 176,
    mutations: 15,
    sizeMutations: 10,
    rarities: 16,
    indexAreas: 22,
    fishingZones: 12,
    activeFishingZones: 4,
    interfaces: 4,
};

export const PROJECT_STATS_LABELS = {
    name: 'Nome do jogo',
    studioName: 'Nome no Roblox Studio',
    placeId: 'Place ID',
    universeId: 'Universe ID',
    dataStoreName: 'DataStore',
    scripts: 'Scripts',
    localScripts: 'LocalScripts',
    moduleScripts: 'ModuleScripts',
    remoteEvents: 'RemoteEvents',
    remoteFunctions: 'RemoteFunctions',
    rods: 'Varas',
    baits: 'Iscas',
    dumbbells: 'Halteres',
    activeFishSpecies: 'Espécies ativas no jogo',
    plannedWikiFish: 'Peixes planejados na Wiki',
    mutations: 'Mutações',
    sizeMutations: 'Mutações de tamanho',
    rarities: 'Raridades',
    indexAreas: 'Áreas do Index',
    fishingZones: 'Zonas de pesca',
    activeFishingZones: 'Zonas de pesca ativas',
    interfaces: 'Interfaces',
};

export const RODS_DATA = [
    { number: 1, key: 'Bamboo', name: 'Bamboo Rod', rarity: 'Common', currency: 'money', priceExact: '0', priceDisplay: 'Free', mutPct: 0.5, obtain: 'inicial', assetId: '94949563918962', fxColor: '#96D7FF' },
    { number: 2, key: 'Dockside', name: 'Dockside Rod', rarity: 'Common', currency: 'money', priceExact: '30', priceDisplay: '$30', mutPct: 0.75, assetId: '134498520183712', fxColor: '#FF6E5A' },
    { number: 3, key: 'Creek', name: 'Creek Rod', rarity: 'Common', currency: 'money', priceExact: '150', priceDisplay: '$150', mutPct: 1, assetId: '95602055715066', fxColor: '#FFA046' },
    { number: 4, key: 'Glasswater', name: 'Glasswater Rod', rarity: 'Uncommon', currency: 'money', priceExact: '4000', priceDisplay: '$4K', mutPct: 1.5, assetId: '85236798444501', fxColor: '#64E6FF' },
    { number: 5, key: 'Surfline', name: 'Surfline Rod', rarity: 'Uncommon', currency: 'money', priceExact: '20000', priceDisplay: '$20K', mutPct: 2, assetId: '130605501392730', fxColor: '#FF9632' },
    { number: 6, key: 'CarbonStrike', name: 'Carbon Strike', rarity: 'Uncommon', currency: 'money', priceExact: '200000', priceDisplay: '$200K', mutPct: 2.5, assetId: '90031171555277', fxColor: '#FF3C3C' },
    { number: 7, key: 'ReefRunner', name: 'Reef Runner', rarity: 'Rare', currency: 'money', priceExact: '1000000', priceDisplay: '$1M', mutPct: 3, assetId: '107740597843333', fxColor: '#28DCBE' },
    { number: 8, key: 'SaltwaterPro', name: 'Saltwater Pro', rarity: 'Rare', currency: 'money', priceExact: '12000000', priceDisplay: '$12M', mutPct: 4, assetId: '91889197248902', fxColor: '#A0C8FF' },
    { number: 9, key: 'Tidebreaker', name: 'Tidebreaker', rarity: 'Rare', currency: 'money', priceExact: '60000000', priceDisplay: '$60M', mutPct: 5, assetId: '74364023091035', fxColor: '#28C8BE' },
    { number: 10, key: 'Titan', name: 'Titan Offshore', rarity: 'Epic', currency: 'money', priceExact: '650000000', priceDisplay: '$650M', mutPct: 6, assetId: '71693404021523', fxColor: '#4696FF' },
    { number: 11, key: 'Phosphor', name: 'Phosphor Rod', rarity: 'Epic', currency: 'money', priceExact: '3200000000', priceDisplay: '$3.2B', mutPct: 7, assetId: '81302629380412', fxColor: '#50FF6E' },
    { number: 12, key: 'Blackfin', name: 'Blackfin Rod', rarity: 'Epic', currency: 'money', priceExact: '30000000000', priceDisplay: '$30B', mutPct: 8, assetId: '81458820186127', fxColor: '#3C6EFF' },
    { number: 13, key: 'Pearlwater', name: 'Pearlwater Rod', rarity: 'Legendary', currency: 'money', priceExact: '150000000000', priceDisplay: '$150B', mutPct: 9, assetId: '124404238702885', fxColor: '#EBE1FF' },
    { number: 14, key: 'Trenchmaster', name: 'Trenchmaster', rarity: 'Legendary', currency: 'money', priceExact: '1300000000000', priceDisplay: '$1.3T', mutPct: 10, assetId: '96990830274842', fxColor: '#FFBE28' },
    { number: 15, key: 'Obsidian', name: 'Obsidian Edge', rarity: 'Legendary', currency: 'money', priceExact: '6800000000000', priceDisplay: '$6.8T', mutPct: 12, assetId: '119896269277198', fxColor: '#FF781E' },
    { number: 16, key: 'GlacierFang', name: 'Glacier Fang', rarity: 'Mythical', currency: 'money', priceExact: '57000000000000', priceDisplay: '$57T', mutPct: 14, assetId: '88348264868408', fxColor: '#AAEBFF' },
    { number: 17, key: 'StormHarpoon', name: 'Storm Harpoon', rarity: 'Mythical', currency: 'money', priceExact: '1500000000000000', priceDisplay: '$1.5Qa', mutPct: 16, assetId: '77441637075904', fxColor: '#46AAFF' },
    { number: 18, key: 'KrakensGrasp', name: "Kraken's Grasp", rarity: 'Mythical', currency: 'money', priceExact: '50000000000000000', priceDisplay: '$50Qa', mutPct: 18, assetId: '125090321308841', fxColor: '#BE3CA0' },
    { number: 19, key: 'Horizon', name: 'Event Horizon', rarity: 'Exotic', currency: 'money', priceExact: '120000000000000000', priceDisplay: '$120Qa', mutPct: 21, assetId: '125929480908643', fxColor: '#AA5AFF' },
    { number: 20, key: 'Leviathan', name: 'Leviathan Spine', rarity: 'Exotic', currency: 'money', priceExact: '4000000000000000000', priceDisplay: '$4Qi', mutPct: 25, assetId: '81474832283461', fxColor: '#28E6FF' },
    { number: 21, key: 'NorthPole', name: 'North Pole Express', rarity: 'Event', currency: 'snowflakes', priceExact: '2500', priceDisplay: '2,500 Snowflakes', mutPct: 12, obtain: 'evento_de_natal', assetId: '113197752009012', fxColor: '#FF4646' },
];

export const BAITS_DATA = [
    { id: 1, key: 'Minhoca', label: 'Worm', rarity: 'Common', weight: 0.05, depth: 32, priceExact: '0', assetId: '117661616061220' },
    { id: 2, key: 'Bolinha de Massa', label: 'Dough Ball', rarity: 'Common', weight: 0.15, depth: 72, priceExact: '250', assetId: '105289736397909' },
    { id: 3, key: 'Cadeado', label: 'Padlock', rarity: 'Uncommon', weight: 0.5, depth: 140, priceExact: '1500', assetId: '117652329646310' },
    { id: 4, key: 'Tijolo', label: 'Brick', rarity: 'Uncommon', weight: 2, depth: 250, priceExact: '10000', assetId: '116177291495299' },
    { id: 5, key: 'Halter', label: 'Dumbbell', rarity: 'Rare', weight: 5, depth: 400, priceExact: '50000', assetId: '80981053536680' },
    { id: 6, key: 'Bola de Boliche', label: 'Bowling Ball', rarity: 'Rare', weight: 10, depth: 600, priceExact: '250000', assetId: '74768895731156' },
    { id: 7, key: 'Mala', label: 'Suitcase', rarity: 'Epic', weight: 25, depth: 860, priceExact: '1500000', assetId: '126066789667358' },
    { id: 8, key: 'Lingote de Metal', label: 'Metal Ingot', rarity: 'Epic', weight: 60, depth: 1220, priceExact: '10000000', assetId: '124650700048847' },
    { id: 9, key: 'Bigorna', label: 'Anvil', rarity: 'Legendary', weight: 150, depth: 1620, priceExact: '100000000', assetId: '96643357205205' },
    { id: 10, key: 'Bau do Tesouro', label: 'Treasure Chest', rarity: 'Legendary', weight: 500, depth: 2000, priceExact: '1000000000', assetId: '96731987808000' },
    { id: 11, key: 'CarEngine', label: 'Car Engine', rarity: 'Mythical', weight: 800, depth: 2520, priceExact: '15000000000', assetId: '139381106693795' },
    { id: 12, key: 'ShipAnchor', label: 'Ship Anchor', rarity: 'Mythical', weight: 1250, depth: 3110, priceExact: '150000000000', assetId: '124536933164945' },
    { id: 13, key: 'StoneStatue', label: 'Stone Statue', rarity: 'Exotic', weight: 1900, depth: 3700, priceExact: '2000000000000', assetId: '109635551273027' },
    { id: 14, key: 'TRexSkull', label: 'T-Rex Skull', rarity: 'Exotic', weight: 2800, depth: 4370, priceExact: '30000000000000', assetId: '121466340999060' },
    { id: 15, key: 'AncientObelisk', label: 'Ancient Obelisk', rarity: 'Divine', weight: 4100, depth: 5040, priceExact: '500000000000000', assetId: '100568019748641' },
    { id: 16, key: 'ShippingContainer', label: 'Shipping Container', rarity: 'Divine', weight: 6000, depth: 5780, priceExact: '10000000000000000', assetId: '85530218813358' },
    { id: 17, key: 'Car', label: 'Car', rarity: 'Celestial', weight: 8500, depth: 6520, priceExact: '200000000000000000', assetId: '72168937789243' },
    { id: 18, key: 'Airplane', label: 'Airplane', rarity: 'Celestial', weight: 12000, depth: 7259, priceExact: '2000000000000000000', assetId: '71335059542822' },
    { id: 19, key: 'GiantBoulder', label: 'Giant Boulder', rarity: 'Immortal', weight: 17500, depth: 8074, priceExact: '20000000000000000000', assetId: '127745629836697' },
    { id: 20, key: 'UprightPiano', label: 'Upright Piano', rarity: 'Immortal', weight: 26000, depth: 8889, priceExact: '200000000000000000000', assetId: '138140450529652' },
    { id: 21, key: 'Pyramid', label: 'Pyramid', rarity: 'Ethereal', weight: 40000, depth: 9778, priceExact: '2000000000000000000000', assetId: '71492857601205' },
    { id: 22, key: 'Meteor', label: 'Meteor', rarity: 'Transcendent', weight: 65000, depth: 10667, priceExact: '20000000000000000000000', assetId: '86351924868871' },
    { id: 23, key: 'Planet', label: 'Planet', rarity: 'Arcane', weight: 110000, depth: 11630, priceExact: '200000000000000000000000', assetId: '118791598575286' },
    { id: 24, key: 'Star', label: 'Star', rarity: 'Ancient', weight: 200000, depth: 12593, priceExact: '2000000000000000000000000', assetId: '84948392580277' },
    { id: 25, key: 'BlackHole', label: 'Black Hole', rarity: 'Cosmic', weight: 400000, depth: 13630, priceExact: '20000000000000000000000000', assetId: '128045196949997' },
    { id: 26, key: 'Singularity', label: 'Singularity', rarity: 'Omnipotent', weight: 1000000, depth: 14815, priceExact: '200000000000000000000000000', assetId: '120851158970923' },
];

export const MUTATIONS_DATA = [
    { id: 0, key: 'Normal', name: 'Normal', weight: 0, multiplier: 1, palette: ['#CEDAE9'], seasonal: false },
    { id: 5, key: 'Golden', name: 'Dourada', weight: 25000, multiplier: 2, palette: ['#AA620D', '#F5B51D', '#FFD954', '#FFF1A4', '#FFF9D6'], seasonal: false },
    { id: 6, key: 'Toxic', name: 'Tóxica', weight: 12000, multiplier: 3, palette: ['#173D22', '#65D72F', '#A8FF21', '#DCFF51', '#762F91'], seasonal: false },
    { id: 4, key: 'Shadow', name: 'Sombria', weight: 6500, multiplier: 5, palette: ['#10101B', '#291641', '#7134A5', '#BD72FF'], seasonal: false },
    { id: 15, key: 'Diamond', name: 'Diamante', weight: 3500, multiplier: 8, palette: ['#8FEAFF', '#F4FDFF', '#43BCE8', '#447ACE', '#C5ADFF'], seasonal: false },
    { id: 1, key: 'Frozen', name: 'Congelada', weight: 1800, multiplier: 12, palette: ['#86DFFF', '#308DCA', '#B9F3FF', '#F0FCFF', '#52E8FF'], seasonal: false },
    { id: 2, key: 'Flaming', name: 'Flamejante', weight: 450, multiplier: 16, palette: ['#30191A', '#D82C17', '#FF691D', '#FFC32E', '#FFF2A0'], seasonal: false },
    { id: 3, key: 'Electric', name: 'Elétrica', weight: 260, multiplier: 20, palette: ['#122B65', '#168FFF', '#37F5FF', '#FFE85C', '#FFFFFF'], seasonal: false },
    { id: 7, key: 'Radioactive', name: 'Radioativa', weight: 170, multiplier: 24, palette: ['#171A18', '#39FF14', '#8DFF3D', '#E6FF36'], seasonal: false },
    { id: 8, key: 'Crystallized', name: 'Cristalizada', weight: 115, multiplier: 28, palette: ['#532A89', '#9F55ED', '#CE92FF', '#EEB2FF', '#F6E5FF'], seasonal: false },
    { id: 9, key: 'Prismatic', name: 'Prismática', weight: 80, multiplier: 35, palette: ['#FF4D70', '#FF9E42', '#FFEB55', '#54F89A', '#4DEFFF', '#5274FF', '#B45CFF'], seasonal: false },
    { id: 10, key: 'Galactic', name: 'Galáctica', weight: 54, multiplier: 42, palette: ['#101638', '#502A94', '#B832B8', '#356BFF', '#FF77C8'], seasonal: false },
    { id: 11, key: 'Celestial', name: 'Celestial', weight: 36, multiplier: 50, palette: ['#FFFDF1', '#FFD66B', '#93E7FF', '#FFF0BA'], seasonal: false },
    { id: 12, key: 'Demonic', name: 'Demoníaca', weight: 20, multiplier: 60, palette: ['#130E12', '#6E0818', '#F01929', '#FF4D17', '#420E46'], seasonal: false },
    { id: 14, key: 'Christmas', name: 'Natalina', weight: 10, multiplier: 75, palette: ['#D92532', '#16743D', '#FFFDF5', '#FFD44A'], seasonal: true },
    { id: 13, key: 'Cosmic', name: 'Cósmica', weight: 5, multiplier: 100, palette: ['#060611', '#261763', '#7B36FF', '#36F4FF', '#E9FEFF'], seasonal: false },
];

export const SIZE_MUTATIONS = [
    { name: 'Normal', tickets: 9900000, scale: 1, bonus: 1 },
    { name: 'Big', tickets: 60000, scale: 1.25, bonus: 1.5 },
    { name: 'Large', tickets: 25000, scale: 1.5, bonus: 2 },
    { name: 'Giant', tickets: 10000, scale: 2, bonus: 3 },
    { name: 'Huge', tickets: 3500, scale: 2.75, bonus: 5 },
    { name: 'Enormous', tickets: 1000, scale: 3.5, bonus: 8 },
    { name: 'Massive', tickets: 400, scale: 4.5, bonus: 12 },
    { name: 'Gigantic', tickets: 90, scale: 6, bonus: 20 },
    { name: 'Titanic', tickets: 9, scale: 8, bonus: 35 },
    { name: 'Colossal', tickets: 1, scale: 12, bonus: 75 },
];

export const RARITIES_DATA = [
    { rank: 1, name: 'Common', pt: 'Comum', economy: 1, color: '#E5E7EB' },
    { rank: 2, name: 'Uncommon', pt: 'Incomum', economy: 2, color: '#55E86B' },
    { rank: 3, name: 'Rare', pt: 'Raro', economy: 4, color: '#3695FF' },
    { rank: 4, name: 'Epic', pt: 'Épico', economy: 8, color: '#B44DFF' },
    { rank: 5, name: 'Legendary', pt: 'Lendário', economy: 16, color: '#FFBE27' },
    { rank: 6, name: 'Mythical', pt: 'Mítico', economy: 32, color: '#FF365D' },
    { rank: 7, name: 'Exotic', pt: 'Exótico', economy: 65, color: '#FF8024' },
    { rank: 8, name: 'Divine', pt: 'Divino', economy: 130, color: '#FFF1CA' },
    { rank: 9, name: 'Celestial', pt: 'Celestial', economy: 275, color: '#62EDFF' },
    { rank: 10, name: 'Immortal', pt: 'Imortal', economy: 550, color: '#D60C31' },
    { rank: 11, name: 'Ethereal', pt: 'Etéreo', economy: 1100, color: '#DAB7FF' },
    { rank: 12, name: 'Transcendent', pt: 'Transcendente', economy: 2250, color: '#3CF6D3' },
    { rank: 13, name: 'Arcane', pt: 'Arcano', economy: 4500, color: '#7952EB' },
    { rank: 14, name: 'Ancient', pt: 'Ancestral', economy: 9000, color: '#C17A45' },
    { rank: 15, name: 'Cosmic', pt: 'Cósmico', economy: 20000, color: '#584499' },
    { rank: 16, name: 'Omnipotent', pt: 'Onipotente', economy: 50000, color: '#FF78CC' },
];

const INDEX_AREAS_BASE = [
    { order: 1, id: 'ShallowWaters', name: 'Shallow Waters', color: 'rgb(54, 238, 219)', assetId: '101429481925912', status: 'Implementada' },
    { order: 2, id: 'CoastalShore', name: 'Coastal Shore', color: 'rgb(40, 220, 235)', assetId: '71242373011991', status: 'Planejada' },
    { order: 3, id: 'CoralReefs', name: 'Coral Reefs', color: 'rgb(255, 128, 108)', assetId: '115992915031966', status: 'Planejada' },
    { order: 4, id: 'KelpForest', name: 'Kelp Forest', color: 'rgb(53, 202, 121)', assetId: '131893235491639', status: 'Planejada' },
    { order: 5, id: 'CoastalWaters', name: 'Coastal Waters', color: 'rgb(35, 184, 229)', assetId: '71344826923908', status: 'Planejada' },
    { order: 6, id: 'TwilightZone', name: 'Twilight Zone', color: 'rgb(104, 139, 255)', assetId: '114338066037250', status: 'Desativada' },
    { order: 7, id: 'OpenOcean', name: 'Open Ocean', color: 'rgb(22, 141, 239)', assetId: '106201337722757', status: 'Planejada' },
    { order: 8, id: 'MesopelagicZone', name: 'Mesopelagic Zone', color: 'rgb(48, 111, 216)', assetId: '115898725013008', status: 'Planejada' },
    { order: 9, id: 'BlueAbyss', name: 'Blue Abyss', color: 'rgb(37, 77, 220)', assetId: '115704067354645', status: 'Planejada' },
    { order: 10, id: 'BathyalZone', name: 'Bathyal Zone', color: 'rgb(72, 81, 184)', assetId: '122868086593765', status: 'Planejada' },
    { order: 11, id: 'AbyssalPlain', name: 'Abyssal Plain', color: 'rgb(98, 72, 201)', assetId: '74211840358572', status: 'Planejada' },
    { order: 12, id: 'SubmarineCanyon', name: 'Submarine Canyon', color: 'rgb(53, 76, 150)', assetId: '125757284141219', status: 'Planejada' },
    { order: 13, id: 'SeaOfDarkness', name: 'Sea of Darkness', color: 'rgb(73, 51, 118)', assetId: '98288229662896', status: 'Desativada' },
    { order: 14, id: 'AbyssalZone', name: 'Abyssal Zone', color: 'rgb(115, 54, 201)', assetId: '85556301873300', status: 'Desativada' },
    { order: 15, id: 'OceanicTrenches', name: 'Oceanic Trenches', color: 'rgb(150, 56, 211)', assetId: '126048620984293', status: 'Planejada' },
    { order: 16, id: 'DeepAbyss', name: 'Deep Abyss', color: 'rgb(83, 32, 170)', assetId: '124338040390532', status: 'Desativada' },
    { order: 17, id: 'HadalZone', name: 'Hadal Zone', color: 'rgb(146, 59, 184)', assetId: '74057487116248', status: 'Planejada' },
    { order: 18, id: 'ForgottenTrench', name: 'Forgotten Trench', color: 'rgb(176, 55, 152)', assetId: '117880234533305', status: 'Desativada' },
    { order: 19, id: 'SunkenKingdom', name: 'Sunken Kingdom', color: 'rgb(232, 170, 53)', assetId: '92969388114773', status: 'Desativada' },
    { order: 20, id: 'EternalAbyss', name: 'Eternal Abyss', color: 'rgb(120, 31, 219)', assetId: '101737371161500', status: 'Desativada' },
    { order: 21, id: 'PrimordialDepths', name: 'Primordial Depths', color: 'rgb(204, 53, 75)', assetId: '72894802689039', status: 'Planejada' },
    { order: 22, id: 'UnexploredAbyss', name: 'Unexplored Abyss', color: 'rgb(56, 19, 95)', assetId: '89818397753441', status: 'Desativada' },
];

export const INDEX_AREAS_DATA = INDEX_AREAS_BASE.map(area => {
    const cat = catalogAreas.find(a => a.id === area.order);
    return { ...area, namePT: cat?.namePT || area.name, subtitle: cat?.subtitle || '' };
});

export const PROGRESSION_ZONES = [
    { id: 1, name: 'Shallow Coast', minPct: 0, maxPct: 2, rankFloor: 1, rankCeil: 3, enabled: true },
    { id: 2, name: 'Coral Waters', minPct: 2, maxPct: 5, rankFloor: 1, rankCeil: 4, enabled: true },
    { id: 3, name: 'Open Sea', minPct: 5, maxPct: 10, rankFloor: 2, rankCeil: 5, enabled: true },
    { id: 4, name: 'Deep Blue', minPct: 10, maxPct: 18, rankFloor: 3, rankCeil: 5, enabled: true },
    { id: 5, name: 'Twilight Zone', minPct: 18, maxPct: 28, rankFloor: 4, rankCeil: 6, enabled: false },
    { id: 6, name: 'Sunken Kingdom', minPct: 28, maxPct: 40, rankFloor: 5, rankCeil: 7, enabled: false },
    { id: 7, name: 'Midnight Ocean', minPct: 40, maxPct: 52, rankFloor: 6, rankCeil: 7, enabled: false },
    { id: 8, name: 'Ancient Depths', minPct: 52, maxPct: 65, rankFloor: 6, rankCeil: 8, enabled: false },
    { id: 9, name: 'Forgotten Trench', minPct: 65, maxPct: 77, rankFloor: 7, rankCeil: 9, enabled: false },
    { id: 10, name: 'Mythological Abyss', minPct: 77, maxPct: 88, rankFloor: 8, rankCeil: 9, enabled: false },
    { id: 11, name: 'The Void', minPct: 88, maxPct: 96, rankFloor: 9, rankCeil: 10, enabled: false },
    { id: 12, name: 'The Last Abyss', minPct: 96, maxPct: 100, rankFloor: 10, rankCeil: 10, enabled: false },
];

export const ACTIVE_ROBLOX_FISH = [
    { id: 1, name: 'SARDINE', key: 'Sardine', rarity: 'Common', weight: 40, profile: 'Dart', speed: 1.18, hz: 2.95, minSize: 0.85, maxSize: 1.2, rate: 3, sellBase: 78, kg: 0.3, regions: [1, 2] },
    { id: 2, name: 'CLOWNFISH', key: 'Clownfish', rarity: 'Common', weight: 25, profile: 'Curious', speed: 1.0, hz: 2.25, minSize: 1.0, maxSize: 1.45, rate: 6, sellBase: 156, kg: 0.6, regions: [1, 2] },
    { id: 3, name: 'BLUE TANG', key: 'BlueTang', rarity: 'Common', weight: 20, profile: 'Glide', speed: 1.05, hz: 1.95, minSize: 1.2, maxSize: 1.7, rate: 10, sellBase: 260, kg: 0.9, regions: [1, 2] },
    { id: 4, name: 'PUFFERFISH', key: 'Pufferfish', rarity: 'Common', weight: 12.5, profile: 'Puff', speed: 0.87, hz: 1.7, minSize: 1.6, maxSize: 2.2, rate: 25, sellBase: 650, kg: 1.2, regions: [1, 2, 3] },
    { id: 5, name: 'LIONFISH', key: 'Lionfish', rarity: 'Common', weight: 2.5, profile: 'Fan', speed: 0.95, hz: 1.62, minSize: 2.5, maxSize: 3.5, rate: 75, sellBase: 1950, kg: 1.5, regions: [1, 2, 3, 4] },
];

const DUMBBELL_NAMES = [
    'Dockwood Dumbbell', 'Brickstack Dumbbell', 'Rubber Hex Dumbbell', 'Crosscut Stone Dumbbell',
    'Barrelhead Dumbbell', 'Copper Rivet Dumbbell', 'Cinder Block Dumbbell', 'Lifebuoy Dumbbell',
    'Anchor Plate Dumbbell', 'Cast Iron Cog', 'Crate Jack Dumbbell', 'Racing Tire Dumbbell',
    'Clampjaw Dumbbell', 'Rail Spike Dumbbell', 'Rescue Beacon Dumbbell', 'Forge Hammer Dumbbell',
    'Hinged Hull Dumbbell', 'Vault Lock Dumbbell', 'Diver Bell Dumbbell', 'Pumpjack Dumbbell',
    'Pearl Clamp Dumbbell', 'Reef Crown Dumbbell', 'Nautilus Coil Dumbbell', 'Tidegate Dumbbell',
    'Shipwreck Chest Dumbbell', 'Sharkjaw Dumbbell', 'Harbor Crane Dumbbell', 'Blue Current Dumbbell',
    'Lobster Claw Dumbbell', 'Deep Sonar Dumbbell', 'Amber Fossil Dumbbell', 'Quartz Prism Dumbbell',
    'Bismuth Steps Dumbbell', 'Jade Guardian Dumbbell', 'Geode Split Dumbbell', 'Sapphire Bridge Dumbbell',
    'Garnet Shield Dumbbell', 'Emerald Canopy Dumbbell', 'Obsidian Shard Dumbbell', 'Diamond Press Dumbbell',
    'Soot Furnace Dumbbell', 'Frost Lock Dumbbell', 'Storm Coil Dumbbell', 'Magnet Fork Dumbbell',
    'Magma Fault Dumbbell', 'Glacier Saw Dumbbell', 'Lightning Cage Dumbbell', 'Sandstone Hourglass Dumbbell',
    'Monsoon Drum Dumbbell', 'Solar Flare Dumbbell', 'Hydraulic Ram Dumbbell', 'Turbofan Dumbbell',
    'Containment Cell Dumbbell', 'Servo Reactor Dumbbell', 'Copper Circuit Dumbbell', 'Cryo Piston Dumbbell',
    'Plasma Foundry Dumbbell', 'Gravity Flywheel Dumbbell', 'Arc Furnace Dumbbell', 'Titan Press Dumbbell',
    'Mooncrater Dumbbell', 'Orbit Gyro Dumbbell', 'Comet Wake Dumbbell', 'Nebula Lantern Dumbbell',
    'Eclipse Gate Dumbbell', 'Red Dwarf Core Dumbbell', 'Asteroid Drill Dumbbell', 'Star Atlas Dumbbell',
    'Pulsar Spire Dumbbell', 'Black Hole Anvil Dumbbell', 'Abyssal Cathedral Dumbbell', 'Kraken Engine Dumbbell',
    'Leviathan Scale Dumbbell', 'Trident Throne Dumbbell', 'Sunken Citadel Dumbbell', 'Hydro Titan Dumbbell',
    'World Anchor Dumbbell', 'Maelstrom Crown Dumbbell', 'Ocean Colossus Dumbbell', 'Oceanbreaker Atlas',
];

const XP_MULT_BY_ID = { 47: 4, 53: 5, 59: 4 };
const PRICE_MULT_BY_ID = { 47: 160, 53: 100, 54: 130, 59: 60, 60: 110, 61: 10, 63: 4 };
const PRICE_BANDS = [
    { through: 8, mult: 2 },
    { through: 16, mult: 24 },
    { through: 29, mult: 6 },
    { through: 40, mult: 20 },
    { through: 46, mult: 13 },
    { through: 52, mult: 7 },
    { through: 58, mult: 4 },
    { through: 64, mult: 3 },
];

function getPriceMult(id) {
    if (PRICE_MULT_BY_ID[id]) return PRICE_MULT_BY_ID[id];
    for (const band of PRICE_BANDS) {
        if (id <= band.through) return band.mult;
    }
    return 6;
}

export function formatBigCompact(bigIntVal) {
    if (bigIntVal === 0n) return 'Free';
    const str = bigIntVal.toString();
    const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid'];
    const tier = Math.floor((str.length - 1) / 3);
    if (tier === 0) return `$${str}`;
    const suffix = suffixes[tier] || `e${tier * 3}`;
    const lead = str.slice(0, str.length - tier * 3);
    const dec = str.slice(str.length - tier * 3, str.length - tier * 3 + 2).replace(/0+$/, '');
    return `$${lead}${dec ? '.' + dec : ''}${suffix}`;
}

export function getXpRequiredForLevel(level) {
    const early = [0n, 12n, 25n, 45n, 80n, 135n, 215n, 330n];
    if (level < early.length) return early[level];
    let num = 100n;
    let den = 1n;
    for (let l = 2; l <= level; l++) {
        num *= 5n;
        den *= 4n;
    }
    return (num + den / 2n) / den;
}

function toBigIntSafe(value, fallback = 0n) {
    try {
        const clean = String(value ?? '').replace(/[^0-9]/g, '');
        return clean ? BigInt(clean) : fallback;
    } catch {
        return fallback;
    }
}

// Recalcula os campos derivados (BigInt, exibição, reps) a partir dos campos editáveis/salvos no banco.
export function hydrateDumbbell(row) {
    const id = Number(row.id) || 1;
    const name = String(row.name || `Dumbbell ${id}`);
    const price = toBigIntSafe(row.priceExact, 0n);
    const xp = toBigIntSafe(row.xpPerRep, 1n) || 1n;
    const xpReq = getXpRequiredForLevel(id);
    const repsNeeded = xpReq > 0n ? (xpReq + xp - 1n) / xp : 1n;
    return {
        id,
        name,
        modelName: row.modelName || `${String(id).padStart(2, '0')}_${name.replace(/ /g, '_')}`,
        priceExact: price.toString(),
        xpPerRep: xp.toString(),
        priceBigInt: price,
        priceDisplay: formatBigCompact(price),
        xpPerRepBigInt: xp,
        xpPerRepDisplay: formatBigCompact(xp).replace('$', ''),
        xpRequiredDisplay: formatBigCompact(xpReq).replace('$', ''),
        strengthAtLevel: id * 5 - 5,
        repsNeeded: repsNeeded.toString(),
    };
}

export const DUMBBELLS_DATA = (() => {
    const list = [];
    let price = 0n;
    let xp = 1n;
    for (let i = 0; i < DUMBBELL_NAMES.length; i++) {
        const id = i + 1;
        if (id === 1) {
            price = 0n;
            xp = 1n;
        } else if (id === 2) {
            price = 25n;
            xp = 2n;
        } else {
            price *= BigInt(getPriceMult(id));
            xp *= BigInt(XP_MULT_BY_ID[id] || 2);
        }
        list.push(hydrateDumbbell({ id, name: DUMBBELL_NAMES[i], priceExact: price.toString(), xpPerRep: xp.toString() }));
    }
    return list;
})();

// Fórmulas reais de pesca (FishingConfig & Progression)
export function calcReachPerPower(strength) {
    const st = Math.max(0, Math.min(16625, Number(strength) || 0));
    const late = Math.max(0, Math.min(1, (st - 2500) / (16625 - 2500)));
    return 0.3 + 0.011 * st + late * late * (1000 - 0.3 - 0.011 * 16625);
}

export function calcLandingDistance(power, strength) {
    const edge = 9; // referência: ShoreZ(73) - REFERENCE_ROOT_Z(64)
    const d = Math.min(edge + 8 + power * calcReachPerPower(strength), 100000);
    return Math.max(edge + 4, d);
}

export function calcCastSpeed(power, strength) {
    const p = Math.max(0, Math.min(100, Number(power) || 0)) / 100;
    return (30 + (Number(strength) || 0) * 0.5) * (0.35 + 0.65 * p);
}

export function calcSpeedTier(speed) {
    if (speed >= 250) return 'SOUND BARRIER BROKEN';
    if (speed >= 170) return 'ON FIRE';
    if (speed >= 110) return 'HEAT';
    return 'Normal';
}

export function calcLuckAt(distance) {
    return 1 + Math.pow(Math.max(0, distance - 9) * 0.035, 0.92);
}

export function calcSinkSpeed(weight) {
    if (!weight || weight <= 0) return 6;
    return 1.5 + 3.2 * Math.log10(1 + weight / 0.05);
}

export function calcDepth(distance, baitWeight) {
    const bottomPoints = [
        [0, 0.009], [0.05, 0.018], [0.1, 0.04], [0.2, 0.075], [0.3, 0.12],
        [0.4, 0.2], [0.5, 0.3], [0.6, 0.42], [0.7, 0.55], [0.8, 0.7], [0.9, 0.85], [1, 1],
    ];
    const x = Math.max(0, Math.min(1, (distance - 9) / 100000));
    let sampleVal = bottomPoints[bottomPoints.length - 1][1];
    if (x <= bottomPoints[0][0]) sampleVal = bottomPoints[0][1];
    else {
        for (let i = 1; i < bottomPoints.length; i++) {
            const [x0, y0] = bottomPoints[i - 1];
            const [x1, y1] = bottomPoints[i];
            if (x <= x1) {
                const u = (x - x0) / (x1 - x0);
                sampleVal = y0 + (y1 - y0) * u * u * (3 - 2 * u);
                break;
            }
        }
    }
    let floorDepth = 2000 * sampleVal;
    const deep = Math.max(0, Math.min(1, (x - 0.58) / 0.42));
    floorDepth += (14815 - 2000) * deep * deep * (3 - 2 * deep);
    const bait = BAITS_DATA.find(b => b.weight === baitWeight) || BAITS_DATA[0];
    return Math.min(floorDepth, bait.depth);
}
