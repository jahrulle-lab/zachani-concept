// Eén bron voor namen, prijzen en kleuren. Straks vervangen door Supabase.
export const PRODUCTS = {
  zenon: {
    id: 'zenon', name: 'Zenon', price: 149, url: 'zenon.html',
    kind: 'Acetaat montuur met metalen veren',
    text: 'Een stevig, vierkant montuur met een gebogen wenkbrauwlijn. Drie metalen puntjes op de hoek, een geribbeld scharnier en slanke metalen veren die open eindigen.',
    facts: [['Montuur', 'Acetaat'], ['Veren', 'Acetaat en metaal'], ['Glas', 'Helder, met blauwe gloed']],
    colors: [
      { id: 'onyx', glow: '#5a544a', name: 'Onyx', note: 'zwart met zilver', dot: ['#0d0d0f', '#c9c6bf'], img: 'zenon-onyx.jpg', frame: 0x08080a, metal: 0xd6d2c8 },
      { id: 'nacht', glow: '#2b3f7d', name: 'Nacht', note: 'donkerblauw met zilver', dot: ['#141a33', '#c9c6bf'], img: 'zenon-nacht.jpg', frame: 0x0f1836, metal: 0xd6d2c8 },
      { id: 'bordeaux', glow: '#6b1f2e', name: 'Bordeaux', note: 'wijnrood met goud', dot: ['#4a0f1b', '#d3b272'], img: 'zenon-bordeaux.jpg', frame: 0x4a0b17, metal: 0xe0bb72 },
    ],
  },
  zephyr: {
    id: 'zephyr', name: 'Zephyr', price: 89, url: 'zephyr.html',
    kind: 'Sportbril met doorlopend spiegelglas',
    text: 'Eén groot, doorlopend glas dat om je gezicht heen buigt. Open onderkant voor vrij zicht naar beneden en een strakke veer die blijft zitten als je beweegt.',
    facts: [['Montuur', 'Half open, omsluitend'], ['Veren', 'Tweekleurig'], ['Glas', 'Doorlopend, vier kleuren met spiegel']],
    colors: [
      { id: 'carbon', glow: '#5b5852', name: 'Carbon', note: 'zwart, grijs glas', dot: ['#101012', '#55565b'], img: 'zephyr-carbon.jpg', free: 'zephyr-carbon-vrij.webp', frame: 0x0b0b0d, accent: 0xc4c6ca, tip: 0x0b0b0d, lens: [0x26272b, 0x26272b, 0x26272b, 0x26272b], mirror: false },
      { id: 'vuur', glow: '#7d2413', name: 'Vuur', note: 'zwart en rood, oranje spiegel', dot: ['#d8262c', '#ff8a1e'], img: 'zephyr-vuur.jpg', free: 'zephyr-vuur-vrij.webp', frame: 0x0b0b0d, accent: 0xd01f26, tip: 0xd01f26, lens: [0xffa21c, 0xff7a10, 0xff4a08, 0xf03000], mirror: true },
      { id: 'ijs', glow: '#10497f', name: 'IJs', note: 'zwart en blauw, blauwe spiegel', dot: ['#1c1d5e', '#1fa8ff'], img: 'zephyr-ijs.jpg', free: 'zephyr-ijs-vrij.webp', frame: 0x0b0b0d, accent: 0x1b1c66, tip: 0x1b1c66, lens: [0x38c4ff, 0x169cff, 0x0a84ff, 0x18b4ff], mirror: true },
      { id: 'mint', glow: '#125a50', name: 'Mint', note: 'grijs en groen, groene spiegel', dot: ['#43d968', '#25d3c0'], img: 'zephyr-mint.jpg', free: 'zephyr-mint-vrij.webp', frame: 0x6f7274, accent: 0x35d158, tip: 0x35d158, lens: [0x3ceaa8, 0x22dcae, 0x18cbc4, 0x22e08c], mirror: true },
      { id: 'prisma', glow: '#6a4a35', name: 'Prisma', note: 'wit, regenboogspiegel', dot: ['#f4f4f2', '#e2571c'], img: 'zephyr-prisma.jpg', free: 'zephyr-prisma-vrij.webp', frame: 0xf2f2ef, accent: 0xf2f2ef, tip: 0x1d1e21, lens: [0xe03a10, 0xe8581a, 0xc3c02a, 0x35a9c4], mirror: true },
    ],
  },
};
export const euro = n => '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0 });
export const colorOf = (p, id) => p.colors.find(c => c.id === id) || p.colors[0];
