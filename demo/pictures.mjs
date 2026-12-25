/** Simple drawings for the example products. We hold no licensed product photographs to use instead. */
const line = (d, w = 16, c = 'currentColor') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const fill = (d, c = 'currentColor') => `<path d="${d}" fill="${c}"/>`
const ring = (x, y, r, w, c = 'currentColor', dash = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`
const dot = (x, y, r, c = 'currentColor') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const box = (x, y, w, h, r = 8, c = 'currentColor') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const around = (x, y, n, draw) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} ${x} ${y})">${draw}</g>`).join('')
const DARK = '#24282b', MID = '#7d868c', PALE = '#c9cfd2'

const wheel = (x, y, r, tyre) => around(x, y, 14, line(`M${x} ${y}V${y - r + 10}`, 2.5, MID)) + ring(x, y, r - tyre / 2, 6, MID) + ring(x, y, r, tyre, DARK) + dot(x, y, 13, DARK)
/** A bicycle: r wheel size, t tyre width. */
function bicycle({ r = 165, t = 24, bars = 'flat', shock = false, battery = false, seat = 300 }) {
  const y = 640, back = 330, front = 870, bb = [555, 655], top = [500, 400], head = [760, 355]
  return wheel(back, y, r, t) + wheel(front, y, r, t) +
    line(`M${back} ${y}L${bb}M${back} ${y}L${top}`, 13) + line(`M${bb}L${top}L${head[0]} ${head[1] + 18}L${bb}`, 24) +
    (battery ? line(`M${bb[0] + 45} ${bb[1] - 68}L${head[0] - 42} ${head[1] + 82}`, 46, DARK) + dot(...bb, 44, DARK) : '') +
    (shock ? line('M530 470L625 430', 24, DARK) + line('M545 463L610 436', 32, MID) : '') +
    line(`M${head[0] - 5} ${head[1] - 15}L${front} ${y}`, shock || bars === 'flat' ? 24 : 15, DARK) +
    line(`M${top}L485 ${seat + 10}`, 12, DARK) + line(`M430 ${seat}Q490 ${seat - 14} 555 ${seat}`, 22, DARK) +
    (bars === 'drop' ? line('M752 335L745 305L815 300Q865 305 850 350Q838 385 795 375', 14, DARK) : line('M755 340L745 300L700 285M745 300L790 296', 15, DARK)) +
    ring(...bb, 38, 10, MID) + line(`M${bb}L605 715M585 718H628`, 13, DARK)
}
const garment = (body, sleeves) => fill(body) + fill(sleeves) + line('M520 235Q600 300 680 235', 12, '#ffffff55')
const teeth = (x, y, r, n) => around(x, y, n, box(x - 7, y - r - 14, 14, 24, 4))
const bottle = box(490, 330, 220, 400, 34) + box(545, 230, 110, 80, 12, DARK) + box(575, 180, 50, 60, 8, DARK) + box(515, 450, 170, 160, 8, '#ffffffcc') + line('M545 500H655M545 545H625', 10, MID)
const bearing = [430, 770].map((x) => ring(x, 450, 105, 46) + ring(x, 450, 62, 18, PALE) + ring(x, 450, 84, 8, DARK, '10 12')).join('')

const DRAWINGS = {
  bike: bicycle({ t: 32, shock: true }), dirt: bicycle({ r: 135, t: 28, seat: 350 }), road: bicycle({ t: 13, bars: 'drop' }), town: bicycle({ t: 18 }),
  ebike: bicycle({ t: 30, battery: true }), kids: bicycle({ r: 120, t: 24, seat: 340 }), folding: bicycle({ r: 105, t: 20, seat: 250 }),
  frame: line('M330 620L560 640L480 340L330 620M480 340L800 300L560 640', 34) + line('M795 265L815 345', 52) + dot(560, 640, 42, DARK) + dot(330, 620, 22, DARK) + line('M480 340L465 280', 30),
  fork: line('M600 130V290', 34, PALE) + line('M490 300H710', 56) + line('M495 320V470M705 320V470', 36, '#b8925a') + line('M495 470V730M705 470V730', 62) + line('M495 510Q600 440 705 510', 30) + line('M465 740H735', 16, MID),
  shock: `<g transform="rotate(-35 600 450)">${box(300, 385, 330, 130, 24)}${box(630, 415, 250, 70, 8, PALE)}${dot(290, 450, 46, DARK)}${dot(900, 450, 46, DARK)}${dot(290, 450, 17, PALE)}${dot(900, 450, 17, PALE)}${box(370, 510, 190, 66, 30, DARK)}</g>`,
  cassette: [250, 215, 180, 145, 110].map((r, i) => teeth(600, 450, r, 40 - i * 6) + ring(600, 450, r - 6, 14, i % 2 ? MID : 'currentColor')).join('') + ring(600, 450, 62, 30, DARK),
  ring: teeth(600, 450, 240, 32) + ring(600, 450, 225, 42) + around(600, 450, 4, line('M600 240L560 350H640Z', 24)) + ring(600, 450, 95, 30),
  rotor: ring(600, 450, 225, 52, 'currentColor', '40 12') + around(600, 450, 6, line('M600 235L645 350L615 385', 20, DARK)) + ring(600, 450, 80, 34, DARK),
  chain: [0, 1, 2, 3, 4, 5, 6].map((i) => `<g transform="translate(${190 + i * 118} ${450 + Math.sin(i / 1.3) * 70})">${box(-20, -34, 160, 68, 34, i % 2 ? 'currentColor' : MID)}${dot(12, 0, 16, DARK)}${dot(108, 0, 16, DARK)}</g>`).join(''),
  mech: line('M470 230L620 330L560 500', 60) + line('M560 500L680 700', 70, DARK) + [[565, 505], [690, 705]].map(([x, y]) => teeth(x, y, 58, 12) + dot(x, y, 58, MID) + dot(x, y, 18, DARK)).join('') + dot(470, 230, 44, DARK),
  crank: teeth(480, 450, 180, 32) + ring(480, 450, 165, 32) + around(480, 450, 4, line('M480 300V400', 28)) + dot(480, 450, 66, DARK) + line('M480 450L900 600', 62, DARK) + dot(900, 600, 18, PALE),
  lever: box(420, 300, 330, 110, 50) + line('M440 400Q350 520 470 680', 38, DARK) + line('M300 260H900', 34, PALE) + box(600, 235, 80, 90, 12, DARK) + line('M745 350Q900 370 930 560', 14, DARK),
  pads: [380, 640].map((x) => fill(`M${x} 330H${x + 190}V500Q${x + 180} 610 ${x + 95} 620Q${x + 10} 610 ${x} 500Z`) + fill(`M${x + 65} 330V240H${x + 125}V330Z`, MID) + dot(x + 95, 270, 14, DARK)).join(''),
  bearing, wheel: around(600, 450, 24, line('M600 450V180', 4, MID)) + ring(600, 450, 285, 34) + ring(600, 450, 262, 8, PALE) + dot(600, 450, 44, DARK) + dot(600, 450, 16, PALE),
  tyre: ring(600, 450, 265, 74) + around(600, 450, 44, box(588, 143, 24, 34, 5, DARK)) + ring(600, 450, 228, 6, '#ffffff66'),
  bottle, bar: line('M190 480L420 480Q490 480 520 420H680Q710 480 780 480H1010', 40) + box(545, 385, 110, 70, 10, MID) + line('M190 480H330M870 480H1010', 54, DARK),
  stem: line('M450 520L760 390', 110) + dot(430, 530, 105) + dot(430, 530, 52, PALE) + dot(790, 378, 100, DARK) + dot(790, 378, 56, PALE),
  grips: [360, 560].map((y) => box(290, y - 50, 620, 100, 40) + box(290, y - 58, 60, 116, 12, MID) + box(850, y - 58, 60, 116, 12, MID) + Array.from({ length: 14 }, (_, i) => line(`M${385 + i * 33} ${y - 30}L${375 + i * 33} ${y + 30}`, 8, '#ffffff44')).join('')).join(''),
  tape: [440, 760].map((x) => ring(x, 450, 95, 90) + ring(x, 450, 85, 5, '#ffffff66') + ring(x, 450, 115, 5, '#ffffff66') + dot(x, 450, 30, DARK)).join(''),
  saddle: fill('M250 430Q270 350 420 360Q640 390 900 380Q990 385 960 430Q900 470 700 450Q520 450 440 520Q330 560 250 430Z') + line('M400 510Q500 590 640 570L850 455', 16, MID),
  post: line('M600 760V430', 92) + line('M600 430V240', 60, '#b8925a') + box(545, 415, 110, 44, 10, DARK) + box(510, 175, 180, 60, 24, DARK),
  pedal: box(390, 300, 380, 300, 34) + box(470, 370, 220, 160, 16, PALE) + line('M330 450H900', 36, MID) + [420, 580, 740].map((x) => dot(x, 325, 11, DARK) + dot(x, 575, 11, DARK)).join(''),
  helmet: fill('M260 540Q250 260 580 240Q900 240 940 500Q850 560 700 545Q470 545 380 600Q290 610 260 540Z') + line('M400 350Q560 290 760 350M390 440Q560 380 800 440', 28, DARK) + fill('M860 440L1030 490L930 530Z', DARK) + line('M420 580Q500 740 610 690L650 550', 12, DARK),
  fullface: fill('M330 470Q310 200 610 200Q880 200 880 440L900 590Q860 720 660 720Q640 640 540 640H420Q340 600 330 470Z') + fill('M560 380Q730 340 890 390L895 510Q730 480 590 530Z', DARK) + fill('M620 230L980 270L870 345Z', DARK) + line('M730 620L830 610M740 660L820 650', 14, DARK),
  jacket: garment('M430 240L520 200H680L770 240L760 730H440Z', 'M430 240L300 640L380 670L460 400ZM770 240L900 640L820 670L740 400Z') + line('M600 260V725', 8, DARK) + fill('M510 205Q600 120 690 205Q600 270 510 205Z', DARK),
  longtop: garment('M430 240L520 210H680L770 240L755 720H445Z', 'M430 240L300 640L370 665L460 400ZM770 240L900 640L830 665L740 400Z'),
  top: garment('M430 240L520 210H680L770 240L755 720H445Z', 'M430 240L310 420L395 470L460 380ZM770 240L890 420L805 470L740 380Z'),
  vest: fill('M430 220L530 210Q600 300 670 210L770 220Q730 380 780 420V720H420V420Q470 380 430 220Z') + box(500, 400, 200, 230, 40, MID) + line('M500 470H700M500 550H700', 8, DARK),
  shorts: fill('M410 250H790L850 640L640 660L600 450L560 660L350 640Z') + box(405, 235, 390, 46, 8, DARK) + line('M430 380L400 540M770 380L800 540', 8, '#ffffff66'),
  trousers: fill('M450 170H750L800 760H660L600 380L540 760H400Z') + box(445, 155, 310, 42, 8, DARK),
  shoe: fill('M290 340L480 310Q560 450 760 480Q930 510 930 600H280Q260 460 290 340Z') + box(265, 590, 680, 56, 26, DARK) + line('M500 390L570 350M550 440L620 400M610 475L680 430', 14, PALE),
  glove: line('M470 420V250M550 400V200M630 400V205M710 420V260M420 560L340 440', 66) + fill('M437 400H743V600Q720 660 680 680H500Q440 640 400 560Z') + box(480, 670, 220, 80, 16, DARK),
  knee: [410, 670].map((x) => fill(`M${x - 20} 220H${x + 140}Q${x + 170} 450 ${x + 130} 700H${x - 10}Q${x - 50} 450 ${x - 20} 220Z`) + box(x - 5, 350, 130, 190, 56, MID) + line(`M${x + 20} 410H${x + 100}M${x + 20} 470H${x + 100}`, 8, DARK)).join(''),
  mudguard: line('M260 640Q330 300 660 300Q850 310 940 430', 52) + line('M620 320L600 480M700 320L690 480', 14, DARK),
  rack: line('M280 330H920M330 330L560 720L640 330M560 720L850 330M300 380H880', 22) + line('M400 300V330M600 300V330M800 300V330', 16, DARK) + dot(560, 720, 26, DARK),
  pack: box(400, 220, 400, 510, 90) + box(455, 460, 290, 210, 36, '#00000033') + line('M455 340H745', 10, DARK) + line('M530 220Q600 110 670 220', 22, DARK) + line('M400 330Q320 480 400 640M800 330Q880 480 800 640', 26, DARK),
  tool: box(360, 390, 480, 130, 56) + line('M400 400L300 220L380 190M480 390L450 200M760 400L880 230M800 510L920 640L870 700M420 515L330 680', 26, MID) + dot(420, 455, 20, DARK) + dot(780, 455, 20, DARK),
  pump: line('M600 230V700', 70) + line('M600 160V230', 24, MID) + line('M470 150H730', 44, DARK) + line('M470 730H730', 40, DARK) + dot(600, 640, 72, DARK) + dot(600, 640, 54, '#fff') + line('M600 640L630 605', 8, '#a63232') + line('M640 690Q860 700 820 450Q790 300 860 240', 16, DARK),
  light: box(360, 330, 340, 200, 70) + fill('M690 340L790 310V550L690 520Z', DARK) + fill('M800 330L1040 240V620L800 530Z', '#f1d98a88') + line('M480 540V620H580V540', 26, DARK) + dot(440, 430, 22, PALE),
  goggles: line('M220 420H980', 60, DARK) + fill('M330 330Q600 270 870 330Q920 480 850 590Q740 610 660 550Q600 500 540 550Q460 610 350 590Q280 480 330 330Z') + fill('M380 375Q600 325 820 375Q850 470 800 540Q730 550 670 500Q600 440 530 500Q470 550 400 540Q350 470 380 375Z', '#5d86a5'),
  glasses: line('M290 380L180 330M910 380L1020 330', 20) + fill('M290 370H575Q570 540 440 550Q310 540 290 370ZM625 370H910Q890 540 760 550Q630 540 625 370Z', '#59707d') + line('M290 370H910', 26),
}

export function pictureOf(product) {
  const drawing = DRAWINGS[product.picture]
  if (!drawing) throw new Error(`No drawing called ${product.picture}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900"><rect width="1200" height="900" fill="#eceeec"/><ellipse cx="600" cy="815" rx="380" ry="18" fill="#dcdfdc"/><g color="${product.colour}">${drawing}</g><text x="600" y="868" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#5d666b">Example picture</text></svg>`
}
