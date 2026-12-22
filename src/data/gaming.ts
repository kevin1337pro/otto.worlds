const series = {
  area:'electronics', maker:'Activision', kind:'PS5-Spiel', department:'Gaming',
  station:'Call of Duty · Technikgalerie', material:'Spielhülle', edition:'PlayStation 5',
} as const;

export const games = [
  {...series, id:'cod-bo6', name:'Call of Duty: Black Ops 6', short:'Black Ops 6', alias:'BO6', testCents:5999,
    description:'Ein Spionagethriller in den frühen Neunzigern. Neben der Kampagne gibt es Mehrspielerpartien und den Zombies-Modus. Die orangefarbene Hülle ist ein eigener Entwurf für OTTO World.'},
  {...series, id:'cod-mw3', name:'Call of Duty: Modern Warfare III', short:'Modern Warfare III', alias:'MW3 Modern Warfare 3', testCents:4499,
    description:'Der dritte Teil der neuen Modern-Warfare-Reihe setzt die Geschichte der Task Force 141 fort. Die rote Stadtsilhouette auf dieser Hülle wurde für den Showroom gestaltet.'},
  {...series, id:'cod-mw2', name:'Call of Duty: Modern Warfare II', short:'Modern Warfare II', alias:'MW2 Modern Warfare 2', testCents:3499,
    description:'Die Kampagne begleitet die Task Force 141 auf internationalen Einsätzen. Die grüne Berglandschaft auf dieser Hülle ist ein eigener Entwurf für die Ausstellung.'},
] as const;
export type GamingProduct = typeof games[number];

