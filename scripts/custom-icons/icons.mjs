// Sage's own icons, drawn to sit beside Phosphor's: a 256 grid, round caps
// and joins, and a line of one width down the middle of each path here.
//
//   lines   centre lines
//   body    closed shapes the fill weight fills in
//   tint    closed shapes the duotone weight tints (body, if left out)
//   cuts    lines the fill weight leaves open instead
//   eyes    [x, y] of each dot, sized per weight unless `eyeSize` says so
//   bold    whatever has to move to make room for the thicker line

const horseHead = [
  'M104,224c0-32,40-44,40-88',
  'M144,136c-8,20-28,28-52,28L71,188a16,16,0,0,1-22,3L30,178a16,16,0,0,1-5-20L66,82C78,62,98,56,128,56V24C184,32,224,80,224,144V224',
];
const horseMane = 'M164,84c14,16,20,36,20,60';
const horseHeadBody = `${horseHead[0]}${horseHead[1].replace('M144,136', '')}Z`;

const horse =
  'M88,24V48L36,80a12,12,0,0,0-4,16l6,10a12,12,0,0,0,15,5L88,100V224h28V160h56l12,64h24V124a28,28,0,0,0-28-28H148C142,60,122,32,88,24Z';
const horseBold =
  'M84,28V52L34,82a12,12,0,0,0-4,16l6,10a12,12,0,0,0,15,5L78,106V220h36V164h50v56h36V128a28,28,0,0,0-28-28H144C138,64,118,36,84,28Z';

const goatFace = {
  face: 'M80,80h96v48l-22,56H102L80,128Z',
  horns: [
    'M116,80C116,48,96,24,64,16c12,20,16,40,16,64',
    'M140,80c0-32,20-56,52-64c-12,20-16,40-16,64',
  ],
  ears: [
    'M80,96C56,84,32,92,16,112c24,16,48,14,64,4',
    'M176,96c24-12,48-4,64,16c-24,16-48,14-64,4',
  ],
  beard: 'M102,184c4,24,12,42,26,56c14-14,22-32,26-56',
};
const goatFaceBold = {
  face: 'M76,84h104v44l-24,56H100L76,128Z',
  horns: [
    'M110,84C110,52,92,28,60,20c12,20,16,40,16,64',
    'M146,84c0-32,18-56,50-64c-12,20-16,40-16,64',
  ],
  ears: [
    'M76,96C54,82,32,90,18,112c22,20,44,18,58,8',
    'M180,96c22-14,44-6,58,16c-22,20-44,18-58,8',
  ],
  beard: 'M100,184c4,22,14,38,28,52c14-14,24-30,28-52',
};
const goatFaceParts = (g) => ({
  lines: [g.face, ...g.horns, ...g.ears, g.beard],
  // The fill weight leaves the beard open, like the cow's muzzle.
  body: [g.face, ...g.horns, ...g.ears],
  tint: [...g.horns, ...g.ears, g.beard],
});

const goat =
  'M80,64,34,92a12,12,0,0,0-4,16l4,7a12,12,0,0,0,12,5L88,116V224h28V172h64v52h28V124a24,24,0,0,0-24-24H140L116,64Z';
const goatHorn = 'M80,64C80,32,112,16,152,32C132,36,120,46,116,64';
const goatBold =
  'M80,68,36,94a12,12,0,0,0-4,16l3,6a12,12,0,0,0,12,5L84,118V220h36V176h52v44h36V128a24,24,0,0,0-24-24H144L122,68Z';
const goatHornBold = 'M80,68C80,30,116,12,160,32C138,38,126,50,122,68';

export const icons = {
  HorseHead: {
    tags: 'animals equestrian riding pony mare stallion mane stable farm pets nature',
    lines: [...horseHead, horseMane],
    cuts: [horseMane],
    body: [horseHeadBody],
    eyes: [[108, 104]],
  },
  HorseStanding: {
    tags: 'animals equestrian riding pony mare stallion stable farm livestock pets nature',
    lines: [horse, 'M208,116c20,4,28,20,28,60'],
    body: [horse],
    bold: {
      lines: [horseBold, 'M200,120c24,2,36,20,36,56'],
      body: [horseBold],
    },
  },
  GoatFace: {
    tags: 'animals livestock farm horns beard billy kid milk dairy cheese nature',
    ...goatFaceParts(goatFace),
    eyes: [
      [108, 124],
      [148, 124],
    ],
    bold: {
      ...goatFaceParts(goatFaceBold),
      eyes: [
        [109, 124],
        [147, 124],
      ],
      eyeSize: 13,
    },
  },
  GoatStanding: {
    tags: 'animals livestock farm horns beard billy kid milk dairy cheese nature',
    lines: [goat, goatHorn, 'M56,120c0,16-4,26-12,36', 'M206,114l22-26'],
    body: [goat, goatHorn],
    bold: {
      lines: [
        goatBold,
        goatHornBold,
        'M50,122c0,14-4,22-12,32',
        'M206,118l24-28',
      ],
      body: [goatBold, goatHornBold],
    },
  },
};
