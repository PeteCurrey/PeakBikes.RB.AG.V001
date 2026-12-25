/**
 * Example products for the local preview (npm run demo). Not stock, and never for the live shop.
 * Every price, cost, stock figure and barcode is made up. Shimano, DT Swiss and Renthal parts are real
 * models, to show how real names fit; everything else belongs to a made-up "Example" brand.
 *
 * Each row: kind, name, brand, price, RRP, picture, colour, sizes, specifications, extras.
 * Sizes are { size: stock }, or one number for a product with no sizes.
 */
const B = 'Example Bikes', C = 'Example Components', W = 'Example Wear', G = 'Example Gear'
const S = 'Shimano', D = 'DT Swiss', R = 'Renthal'
const frames = (s, m, l, xl) => ({ S: s, M: m, L: l, XL: xl })

const bike = (frame, wheel, gears, brakes, more = {}) => ({ 'Frame Material': frame, 'Wheel Size': wheel, 'Gear Count': gears, 'Brake Type': brakes, ...more })
const geometry = { Reach: '460 mm (M)', Stack: '625 mm (M)', 'Head Tube Angle': '65.5°', 'Effective Seat Tube Angle': '76.5°', 'Chainstay Length': '437 mm', Wheelbase: '1,205 mm (M)' }

const BIKES = [
  ['full-suspension', 'Trail 140 Full Suspension Bike', B, 2799, 3199, 'bike', '#3f6b52', frames(1, 3, 2, 0), bike('Aluminium', '29"', '12', 'Hydraulic disc', { 'Suspension Travel': '140 mm' }), { featured: true, geometry }],
  ['full-suspension', 'Enduro 170 Carbon Bike', B, 4499, 4499, 'bike', '#b4472e', frames(0, 1, 1, 1), bike('Carbon', '29"', '12', 'Hydraulic disc', { 'Suspension Travel': '170 mm' }), { geometry }],
  ['hardtail', 'Alloy Trail Hardtail 29', B, 899, 899, 'bike', '#2f5d8a', frames(2, 4, 3, 1), bike('Aluminium', '29"', '10', 'Hydraulic disc', { 'Suspension Travel': '120 mm' }), { geometry }],
  ['hardtail', 'Steel Hardcore Hardtail', B, 1299, 1499, 'bike', '#c79a2b', frames(0, 2, 1, 0), bike('Steel', '27.5"', '12', 'Hydraulic disc', { 'Suspension Travel': '140 mm' })],
  ['downhill', 'Gravity 200 Downhill Bike', B, 3999, 3999, 'bike', '#2b2f33', { M: 1, L: 0 }, bike('Aluminium', '29"', '7', 'Hydraulic disc', { 'Suspension Travel': '200 mm' })],
  ['dirt-jump', 'Dirt Jump 26', B, 649, 649, 'dirt', '#7a3f77', 2, bike('Steel', '26"', '1', 'Mechanical disc')],
  ['road', 'Endurance Road Disc', B, 1599, 1799, 'road', '#1f4e79', { '52 cm': 1, '54 cm': 2, '56 cm': 2, '58 cm': 0 }, bike('Carbon', '700C', '22', 'Hydraulic disc'), { featured: false }],
  ['road', 'Club Road Alloy', B, 849, 849, 'road', '#a63232', { '52 cm': 0, '54 cm': 1, '56 cm': 3 }, bike('Aluminium', '700C', '18', 'Mechanical disc')],
  ['gravel', 'Peak District Gravel', B, 1449, 1449, 'road', '#6d7355', { S: 1, M: 2, L: 2 }, bike('Aluminium', '700C', '12', 'Hydraulic disc')],
  ['gravel', 'Titanium Adventure Gravel', B, 2899, 2899, 'road', '#8d9499', { M: 0, L: 0 }, bike('Titanium', '700C', '24', 'Hydraulic disc'), { supplier: 4 }],
  ['hybrid', 'City Hybrid 8', B, 549, 599, 'town', '#40515f', { S: 2, M: 3, L: 1 }, bike('Aluminium', '700C', '8', 'Hydraulic disc')],
  ['electric', 'E-Trail 150', B, 4299, 4699, 'ebike', '#3b4a3f', frames(0, 1, 2, 0), bike('Aluminium', '29"', '12', 'Hydraulic disc', { 'Suspension Travel': '150 mm', 'Motor Manufacturer': 'Example Drive', 'Motor Torque': '85 Nm', 'Battery Capacity': '630 Wh' }), { featured: true, ship: 'ebike_freight' }],
  ['electric', 'E-Town Step Through', B, 1899, 1899, 'ebike', '#7f9fae', { M: 2, L: 1 }, bike('Aluminium', '700C', '8', 'Hydraulic disc', { 'Motor Manufacturer': 'Example Drive', 'Motor Torque': '50 Nm', 'Battery Capacity': '400 Wh' }), { ship: 'ebike_freight' }],
  ['kids', 'Junior Trail 24', B, 399, 399, 'kids', '#d2632a', 3, bike('Aluminium', '24"', '8', 'Mechanical disc')],
  ['kids', 'First Pedals 16', B, 229, 259, 'kids', '#2e8b85', 5, bike('Aluminium', '16"', '1', 'Rim')],
  ['bmx', 'Street BMX 20', B, 429, 429, 'dirt', '#30343a', 2, bike('Steel', '20"', '1', 'Rim')],
  ['folding', 'Commuter Folder 20', B, 699, 699, 'folding', '#456b9a', 1, bike('Aluminium', '20"', '7', 'Mechanical disc')],
]

const speed = (n) => ({ 'Drivetrain Speed Compatibility': `${n}-speed` })
const PARTS = [
  ['frame', 'Trail 140 Frame Only', C, 1199, 1199, 'frame', '#3f6b52', frames(0, 1, 1, 0), { 'Wheel Size Compatibility': '29"', 'Axle Spacing / Standard': 'Boost 148 mm', Material: 'Aluminium' }, { ship: 'oversized' }],
  ['frame', 'Steel Hardtail Frame', C, 499, 549, 'frame', '#c79a2b', frames(1, 1, 1, 0), { 'Wheel Size Compatibility': '27.5"', 'Axle Spacing / Standard': 'Boost 148 mm', Material: 'Steel' }, { ship: 'oversized' }],
  ['fork', 'F 535 ONE Fork', D, 949, 1049, 'fork', '#22262a', { '140 mm': 1, '150 mm': 1 }, { 'Wheel Size Compatibility': '29"', 'Axle Spacing / Standard': 'Boost 110 mm', 'Steerer / Clamp Diameter': 'Tapered' }, { option: 'travel' }],
  ['fork', 'Trail 130 Air Fork', C, 379, 379, 'fork', '#5a636b', 2, { 'Wheel Size Compatibility': '29"', 'Axle Spacing / Standard': 'Boost 110 mm', 'Steerer / Clamp Diameter': 'Tapered' }],
  ['suspension', 'R 535 ONE Rear Shock', D, 549, 549, 'shock', '#22262a', { '210 x 50 mm': 1, '210 x 55 mm': 0 }, { Material: 'Aluminium' }, { supplier: 3 }],
  ['suspension', 'Coil Shock 230 x 60', C, 329, 379, 'shock', '#b4472e', 1, { Material: 'Steel coil, aluminium body' }],
  ['cassettes', 'Deore XT CS-M8100 Cassette', S, 129.99, 159.99, 'cassette', '#9aa2a8', { '10-45T': 2, '10-51T': 4 }, { ...speed(12), Material: 'Steel and aluminium' }, { option: 'ratio', real: 'CS-M8100' }],
  ['chains', 'Deore XT CN-M8100 Chain', S, 39.99, 49.99, 'chain', '#9aa2a8', 12, { ...speed(12), Material: 'Steel' }, { real: 'CN-M8100' }],
  ['rear-derailleurs', 'Deore XT RD-M8100 Rear Derailleur', S, 99.99, 119.99, 'mech', '#30363b', 3, speed(12), { real: 'RD-M8100' }],
  ['shifters', 'Deore XT SL-M8100 Shifter', S, 54.99, 64.99, 'lever', '#30363b', 4, speed(12), { real: 'SL-M8100' }],
  ['cranksets', 'Deore XT FC-M8100 Crankset', S, 169.99, 199.99, 'crank', '#30363b', { '170 mm': 1, '175 mm': 0 }, speed(12), { option: 'length', real: 'FC-M8100', supplier: 6 }],
  ['chainrings', 'Narrow Wide Chainring', C, 34.99, 34.99, 'ring', '#b4472e', { '30T': 2, '32T': 5, '34T': 0 }, { ...speed(12), Material: 'Aluminium' }, { option: 'teeth' }],
  ['bottom-brackets', 'Threaded Bottom Bracket', C, 24.99, 24.99, 'bearing', '#59636b', 6, { 'Axle Spacing / Standard': '24 mm axle', Material: 'Aluminium' }],
  ['brakes', 'Deore XT BR-M8120 Disc Brake', S, 179.99, 209.99, 'lever', '#22262a', { Front: 2, Rear: 1 }, { 'Brake Mount Standard': 'Post mount' }, { option: 'position', real: 'BR-M8120' }],
  ['disc-rotors', 'RT-MT800 Disc Rotor', S, 49.99, 59.99, 'rotor', '#aab1b6', { '180 mm': 5, '203 mm': 2 }, { 'Brake Mount Standard': 'Center Lock' }, { option: 'size', real: 'RT-MT800' }],
  ['brake-pads', 'Sintered Disc Brake Pads', C, 17.99, 17.99, 'pads', '#8a5a3b', 24, { Material: 'Sintered metal' }],
  ['wheels', 'EX 1700 SPLINE 29 Wheelset', D, 699, 799, 'wheel', '#22262a', 1, { 'Wheel Size': '29"', 'Axle Spacing / Standard': 'Boost 110 / 148 mm', Material: 'Aluminium' }, { ship: 'oversized' }],
  ['wheels', 'Road Disc Wheelset 700C', C, 299, 299, 'wheel', '#59636b', 2, { 'Wheel Size': '700C', 'Axle Spacing / Standard': '100 / 142 mm', Material: 'Aluminium' }, { ship: 'oversized' }],
  ['tyres', 'Grip Trail Tyre', C, 44.99, 54.99, 'tyre', '#26292c', { '27.5 x 2.4"': 3, '29 x 2.4"': 8, '29 x 2.6"': 0 }, { 'Wheel Size': '29"' }, { option: 'size', featured: true }],
  ['tyres', 'Fast Gravel Tyre 700 x 40', C, 36.99, 36.99, 'tyre', '#7b5a3c', 6, { 'Wheel Size': '700C' }],
  ['tubeless', 'Tubeless Sealant 500 ml', C, 13.99, 13.99, 'bottle', '#3f7a5c', 15, { Material: 'Latex sealant' }],
  ['tyre-inserts', 'Rim Protector Insert Pair', C, 59.99, 69.99, 'tyre', '#5d8f4e', 2, { 'Wheel Size': '29"' }],
  ['handlebars', 'Fatbar 35 Handlebar', R, 79.99, 89.99, 'bar', '#22262a', { '20 mm rise': 2, '30 mm rise': 3 }, { 'Steerer / Clamp Diameter': '35 mm', Material: 'Aluminium' }, { option: 'rise' }],
  ['stems', 'Apex 35 Stem', R, 84.99, 84.99, 'stem', '#22262a', { '40 mm': 1, '50 mm': 2 }, { 'Steerer / Clamp Diameter': '35 mm', Material: 'Aluminium' }, { option: 'length' }],
  ['grips', 'Traction Lock-On Grips', R, 24.99, 24.99, 'grips', '#30363b', 9, { Material: 'Rubber' }],
  ['bar-tape', 'Cushioned Bar Tape', C, 19.99, 19.99, 'tape', '#1f4e79', { Black: 6, Blue: 2 }, { Material: 'Foam' }, { option: 'colour' }],
  ['headsets', 'Tapered Headset', C, 39.99, 39.99, 'bearing', '#2f5d8a', 3, { 'Steerer / Clamp Diameter': '1 1/8 to 1.5"', Material: 'Aluminium' }],
  ['saddle', 'All Day Saddle', C, 49.99, 59.99, 'saddle', '#2b2f33', { '143 mm': 3, '155 mm': 2 }, { Material: 'Synthetic cover, steel rails' }, { option: 'width' }],
  ['dropper-posts', 'Dropper Post 31.6', C, 149, 179, 'post', '#30363b', { '150 mm': 2, '180 mm': 1 }, { 'Steerer / Clamp Diameter': '31.6 mm', Material: 'Aluminium' }, { option: 'travel' }],
  ['pedals', 'Deore XT PD-M8100 Pedals', S, 84.99, 99.99, 'pedal', '#59636b', 4, { Material: 'Aluminium' }, { real: 'PD-M8100' }],
  ['pedals', 'Flat Pedals', C, 44.99, 44.99, 'pedal', '#b4472e', { Black: 5, Red: 3 }, { Material: 'Nylon' }, { option: 'colour' }],
]

const wear = (material, rating) => ({ Material: material, ...(rating && { 'Weather / Waterproof Rating': rating }) })
const sizes = (s, m, l, xl) => ({ S: s, M: m, L: l, XL: xl })
const helmet = { Material: 'Polycarbonate shell, EPS liner', 'Size Range': '51 to 61 cm' }
const GEAR = [
  ['trail', 'Trail Helmet', G, 79.99, 99.99, 'helmet', '#3f6b52', { S: 2, M: 5, L: 3 }, helmet, { featured: true }],
  ['trail', 'Light Trail Helmet', G, 129.99, 129.99, 'helmet', '#d8dcdc', { S: 0, M: 2, L: 2 }, helmet],
  ['full-face', 'Gravity Full-Face Helmet', G, 189.99, 219.99, 'fullface', '#2b2f33', { S: 1, M: 1, L: 0 }, helmet],
  ['full-face', 'Junior Full-Face Helmet', G, 109.99, 109.99, 'fullface', '#d2632a', 3, helmet],
  ['jackets', 'Waterproof Trail Jacket', W, 139, 169, 'jacket', '#2f5d8a', sizes(2, 4, 3, 1), wear('Recycled polyester', 'Waterproof 10,000 mm'), { featured: true }],
  ['jackets', 'Packable Windproof', W, 64.99, 64.99, 'jacket', '#d9a324', sizes(1, 2, 0, 0), wear('Nylon', 'Windproof')],
  ['shorts', 'Trail Shorts', W, 59.99, 74.99, 'shorts', '#444b50', sizes(3, 6, 4, 2), wear('Stretch nylon')],
  ['shorts', 'Winter Riding Trousers', W, 89.99, 89.99, 'trousers', '#2b2f33', sizes(1, 2, 2, 0), wear('Stretch nylon', 'Showerproof')],
  ['jerseys', 'Long Sleeve Trail Jersey', W, 39.99, 39.99, 'longtop', '#7a3f77', sizes(2, 3, 3, 1), wear('Polyester')],
  ['jerseys', 'Short Sleeve Road Jersey', W, 44.99, 54.99, 'top', '#a63232', sizes(1, 1, 2, 0), wear('Polyester')],
  ['shoes', 'Flat Pedal Shoes', W, 99.99, 119.99, 'shoe', '#59636b', { 'UK 7': 1, 'UK 8': 2, 'UK 9': 3, 'UK 10': 2, 'UK 11': 0 }, wear('Synthetic, rubber sole')],
  ['shoes', 'Clip-In Trail Shoes', W, 119.99, 119.99, 'shoe', '#2b2f33', { 'UK 8': 0, 'UK 9': 0, 'UK 10': 0 }, wear('Synthetic, rubber sole')],
  ['gloves', 'Lightweight Trail Gloves', W, 24.99, 24.99, 'glove', '#3f6b52', sizes(4, 6, 5, 2), wear('Polyester, synthetic palm')],
  ['gloves', 'Winter Gloves', W, 34.99, 39.99, 'glove', '#2b2f33', sizes(2, 3, 1, 0), wear('Softshell', 'Windproof')],
  ['base-layers', 'Merino Base Layer', W, 54.99, 54.99, 'longtop', '#8d9499', sizes(1, 3, 2, 1), wear('Merino blend')],
  ['pads', 'Slip-On Knee Pads', W, 64.99, 79.99, 'knee', '#2b2f33', { S: 2, M: 3, L: 1 }, wear('Impact foam')],
  ['pads', 'Elbow Pads', W, 44.99, 44.99, 'knee', '#444b50', { S: 1, M: 2, L: 2 }, wear('Impact foam')],
  ['body-armour', 'Protection Vest', W, 129.99, 129.99, 'vest', '#2b2f33', { M: 1, L: 1 }, wear('Mesh, impact foam')],
  ['mudguards', 'Front Mudguard', G, 12.99, 12.99, 'mudguard', '#2b2f33', 20, wear('Polypropylene')],
  ['racks', 'Rear Pannier Rack', G, 39.99, 49.99, 'rack', '#444b50', 4, wear('Aluminium')],
  ['tubeless', 'Tubeless Repair Kit', G, 16.99, 16.99, 'tool', '#3f7a5c', 8, wear('Steel, rubber plugs')],
  ['hydration', 'Hydration Pack 10 Litre', G, 74.99, 89.99, 'pack', '#456b9a', 3, wear('Ripstop nylon', 'Showerproof')],
  ['storage', 'Frame Bag', G, 29.99, 29.99, 'pack', '#6d7355', 5, wear('Ripstop nylon', 'Showerproof')],
  ['tools', 'Multi-Tool 14', G, 27.99, 27.99, 'tool', '#8d9499', 10, wear('Steel')],
  ['tools', 'Track Pump', G, 44.99, 54.99, 'pump', '#b4472e', 6, wear('Steel')],
  ['lighting', 'Trail Light Set 1200', G, 119.99, 149.99, 'light', '#2b2f33', 2, wear('Aluminium', 'IPX5')],
  ['lighting', 'Commuter Light Pair', G, 34.99, 34.99, 'light', '#a63232', 11, wear('Plastic', 'IPX4')],
  ['maintenance', 'Bike Cleaner 1 Litre', G, 9.99, 9.99, 'bottle', '#2e8b85', 30, wear('Biodegradable cleaner')],
  ['maintenance', 'All Weather Chain Lube', G, 8.99, 8.99, 'bottle', '#c79a2b', 25, wear('Wax emulsion')],
  ['goggles', 'Trail Goggles', G, 49.99, 64.99, 'goggles', '#d2632a', 4, wear('Polycarbonate lens')],
  ['goggles', 'Photochromic Riding Glasses', G, 89.99, 89.99, 'glasses', '#30363b', 3, wear('Polycarbonate lens')],
]

/** Two that customers cannot see, so admin shows every status. */
const HIDDEN = [
  ['hardtail', 'Unfinished Hardtail Listing', B, 999, 999, 'bike', '#8d9499', 0, bike('Aluminium', '29"', '11', 'Hydraulic disc'), { status: 'draft' }],
  ['tools', 'Discontinued Mini Pump', G, 14.99, 14.99, 'pump', '#8d9499', 0, wear('Plastic'), { status: 'archived' }],
]

const slugOf = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const row = (type) => ([kind, name, brand, price, rrp, picture, colour, stock, specs, extra = {}]) => ({
  type, kind, name, brand, price, rrp, picture, colour, specs, extra: { status: 'published', ...extra }, slug: `example-${slugOf(name)}`,
  variants: typeof stock === 'number' ? [{ title: 'Standard', stock }] : Object.entries(stock).map(([title, n]) => ({ title, stock: n, option: extra.option ?? 'size' })),
})
export const EXAMPLE_PRODUCTS = [...[...BIKES, HIDDEN[0]].map(row('bicycle')), ...PARTS.map(row('component')), ...[...GEAR, HIDDEN[1]].map(row('accessory'))]
export const EXAMPLE_BRANDS = [B, C, W, G, S, D, R].map((name) => ({ name, slug: slugOf(name) }))
