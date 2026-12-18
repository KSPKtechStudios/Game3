// Muinaissuomalainen mytologia: seitakivien jumalat, loitsut ja siunaukset.
// Säkeet ovat Sarajaa varten kirjoitettuja, Kalevala-mittaa mukailevia.

export const INTRO =
  'Pohjolan rajamailla lepää Saraja, saari jonka seitakivissä vanhat jumalat nukkuvat. ' +
  'Sampo on vaiennut, ja pimeän tullen hiidet nousevat korvesta. ' +
  'Etsi viisi seitaa, herätä niiden haltijat ja anna Sammon jauhaa jälleen.';

export const GODS = [
  {
    id: 'ukko', name: 'Ukko', title: 'Ylijumala, ukkosen herra', color: 0x9cc4ff,
    verse: ['Ukko ylinen ukkoinen,', 'pilven päällä istuvainen,', 'anna vasama tulinen,', 'salama sininen säihky!'],
    blessing: 'Ukon vasama: öisin salama iskee lähelläsi vaaniviin hiisiin, ja iskusi ovat kovempia.',
  },
  {
    id: 'tapio', name: 'Tapio', title: 'Salon isäntä, metsän kuningas', color: 0x7fe08a,
    verse: ['Tapio, salon isäntä,', 'korven kuulu kuningas,', 'anna askel ahavainen,', 'jalka kevyt kuusikossa.'],
    blessing: 'Tapion askel: kestävyys +50, ja se palautuu nopeammin havumetsässä.',
  },
  {
    id: 'ahti', name: 'Ahti', title: 'Aaltojen valtias', color: 0x6fd6e8,
    verse: ['Ahti, aaltojen urohoinen,', 'veen syvän vartijainen,', 'kanna kaislan kaunihisti,', 'uita uupumatta poikaa.'],
    blessing: 'Ahdin aalto: uit nopeasti, eikä uiminen väsytä.',
  },
  {
    id: 'mielikki', name: 'Mielikki', title: 'Metsän emäntä', color: 0xf0b8e0,
    verse: ['Mielikki, metsän emäntä,', 'hunajainen huoltajani,', 'mesimarjat makeuta,', 'veret vahvaksi valmista.'],
    blessing: 'Mielikin mesi: elinvoima +50, ja marjat parantavat kaksinkertaisesti.',
  },
  {
    id: 'vainamoinen', name: 'Väinämöinen', title: 'Tietäjä iänikuinen', color: 0xffe08a,
    verse: ['Vaka vanha Väinämöinen,', 'tietäjä iänikuinen,', 'lainaa laulu suulleni,', 'sanat suuret, syntysanat.'],
    blessing: 'Syntysanat: paina Q laulaaksesi lähellä olevat hiidet suohon (40 s välein).',
  },
];

export const ITEM_NAMES = { puu: 'puuta', ydinpuu: 'ydinpuuta', jalopuu: 'jalopuuta', kivi: 'kiveä', mustikka: 'mustikkaa', lakka: 'lakkaa', vadelma: 'vadelmaa', paisti: 'paistia', raakaliha: 'raakaa lihaa', nahka: 'nahkaa', luu: 'luuta', keihas: 'keihäs', jousi: 'jousi', puunuoli: 'puunuolta', sieni: 'sieniä', tuohi: 'tuohta', pihka: 'pihkaa', soihtu: 'soihtu' };
