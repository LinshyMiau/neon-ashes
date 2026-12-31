// Single source of truth for the game's code-drawn visual language.
// Keep this module pure: no DOM, canvas, window or gameplay-state access.
const freeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(freeze);
  return Object.freeze(value);
};

export const PALETTE = freeze({
  // Shared foundation colours used by primitives, materials and effects.
  void: '#070b14',
  night: '#0c1422',
  nightRaised: '#142234',
  shadow: '#060b12',
  asphalt: '#101923',
  asphaltShadow: '#0a111b',
  asphaltHighlight: '#263440',
  asphaltGrit: '#35414b',
  pavement: '#25323d',
  pavementHighlight: '#46545d',
  facade: '#27303d',
  facadeShadow: '#151e2a',
  facadeHighlight: '#53606b',
  metal: '#63727d',
  glass: '#0d1b29',
  glassReflection: '#2a5260',
  windowCool: '#73dfe3',
  windowWarm: '#efbb78',
  neonCyan: '#5de8e4',
  neonMagenta: '#f06aac',
  neonViolet: '#a07af5',
  amber: '#f3bf72',
  danger: '#f16f78',
  rain: '#5f879b',
  text: '#d8e8e8',
  mutedText: '#91a9b6',

  // Shared application-shell CSS tokens are applied through render-theme-dom.js.
  chrome: {
    bg: '#08121b',
    panel: '#101f2b',
    panelRaised: '#172a38',
    line: '#355263',
    muted: '#8aa2ad',
    ink: '#e1edf0',
    cyan: '#76d9d5',
    gold: '#f2c978',
    red: '#df7779'
  },

  exterior: {
    background: '#081323',
    rain: '#355366',
    weather: {
      haze: '#30465e',
      rainFar: '#294454',
      rainMid: '#52798b',
      rainNear: '#83aab8'
    },
    ground: {
      base: '#101d30',
      tileShades: ['#13243a', '#162940', '#1a2e45'],
      textureMarks: ['#2b4058', '#334963', '#263a50'],
      road: '#1b2a3d',
      roadMark: '#596d85',
      debris: '#3d5268'
    },
    streetscape: {
      pavement: '#192c41', paving: '#253950', pavingHighlight: '#536b83', pavingJoint: '#13243a',
      curb: '#74869a', curbShadow: '#14263a', crosswalk: '#8799ad',
      puddle: '#123542', puddleHighlight: '#4a929d', drain: '#101c24', drainBar: '#64777c',
      manhole: { shadow: '#0b1722', rim: '#687987', face: '#263a49', slot: '#142533', highlight: '#84939d', bolt: '#b0bbc0' },
      hydrant: { shadow: '#17202a', body: '#943f4b', highlight: '#c96b6d', cap: '#e4b66f', metal: '#8b9ba2' },
      utilityPole: { shadow: '#0b1722', body: '#354b61', highlight: '#71869b', crossarm: '#26394d', insulator: '#9aabb6' },
      utilityWireShadow: '#091522', utilityWire: '#829bad',
      hazardStripe: { shadow: '#111b27', yellow: '#d5aa45', dark: '#202c3a', highlight: '#f0ca67' },
      lampHousing: '#14263a', lampPole: '#394e68', lampWarm: '#f3bf72', lampCool: '#5de8e4',
      facadeShadow: '#07131b', roofWear: '#4b5e75',
      lawn:'#10242a',roof:'#1d2b41',roofLine:'#111e31',roofEdge:'#354966',siding:'#303d50',sidingLine:'#202c40',sidingHighlight:'#485a72',trim:'#46576d',brick:'#4a2f31',brickLine:'#2b1c22',glassLit:'#f2a94a',glassDark:'#111925',curtainLit:'#b9672f',curtainDark:'#27303f',frame:'#2a2220',door:'#252c3b',doorPanel:'#333c4e',doorMat:'#6a4d2e',brass:'#ffd27a',metal:'#6b7482',step:'#565d69',stepEdge:'#2d323c',unit:'#9aa1a6',unitDark:'#30363f',lawnTuft:'#1e3b3b',fence:'#3a2c26',facadeFoundation: '#192b40', facadeGrime: '#13243a',
      facadeWear: '#64748b', facadeSign: '#142733',
      houseRoof: {
        shadow: '#111b25', rear: '#20344a', front: '#283d56',
        ridge: '#71849a', course: '#182b42', courseWear: '#3d536b',
        ventShadow: '#101a23', ventFace: '#4a6179', ventLip: '#91a2b6', ventSlat: '#1d3148'
      },
      houseDetails: {
        roofShadow: '#111a25', roofSeam: '#192738', roofHighlight: '#304258',
        windowRecess: '#0e1722', windowGlint: '#ffe0a2',
        windowSillShadow: '#1a2631', windowSill: '#77838a', curtainFold: '#8f5a3e',
        metalHighlight: '#aab5b8', fittingShadow: '#17232d', pipeHighlight: '#a0adb1',
        acGrille: '#aeb8b8', meterFace: '#c5c6b9', meterNeedle: '#8c493d',
        mailbox: '#334955', mailboxHighlight: '#718793', mailboxSlot: '#192733',
        binShadow: '#172429', bin: '#354d49', binLid: '#60776d', binHighlight: '#81948a',
        signEdge: '#b68c57', signFace: '#1a2836',
        doorShadow: '#151d29', doorHighlight: '#859097'
      }
    },
    buildingKits: {
      residential:{
        roof:'#1c2b3b',roofLine:'#101c29',roofEdge:'#34495b',
        siding:'#344451',sidingLine:'#202e39',sidingHighlight:'#526371',
        trim:'#3b4b5a',brick:'#3d2d32',brickLine:'#281e25',
        glassDark:'#111c28',curtainDark:'#29313d',frame:'#222d34',
        door:'#202d38',doorPanel:'#2b3945',doorMat:'#4b3e32',brass:'#a28b62',
        metal:'#5b6c76',step:'#46545f',stepEdge:'#27343d',unit:'#61737a',unitDark:'#29363e'
      },
      workshop:{
        roof:'#192a35',roofLine:'#0d1b25',roofEdge:'#304651',
        siding:'#33454b',sidingLine:'#1d2f35',sidingHighlight:'#53696b',
        trim:'#3b5259',brick:'#3b2d31',brickLine:'#281e23',
        glassDark:'#101c25',curtainDark:'#26343a',frame:'#202d32',
        door:'#1c2b32',doorPanel:'#2a3d43',doorMat:'#403b31',brass:'#9c895f',
        metal:'#596f72',step:'#43545a',stepEdge:'#25363b',unit:'#687a78',unitDark:'#293a3b'
      },
      substation:{
        roof:'#182b3a',roofLine:'#0d1a27',roofEdge:'#314a5a',
        siding:'#30434f',sidingLine:'#1d303c',sidingHighlight:'#4c6572',
        trim:'#3b5360',brick:'#3c2d32',brickLine:'#281e25',
        glassDark:'#101c29',curtainDark:'#26343e',frame:'#1e2d36',
        door:'#1d2c38',doorPanel:'#2a3d4a',doorMat:'#4a4032',brass:'#b08a54',
        metal:'#647b84',step:'#43545f',stepEdge:'#24343e',unit:'#75827c',unitDark:'#2a3940'
      },
      market:{
        roof:'#202737',roofLine:'#111824',roofEdge:'#3d475b',
        siding:'#3c3c4a',sidingLine:'#292a37',sidingHighlight:'#5a5261',
        trim:'#494553',brick:'#422b36',brickLine:'#2b202b',
        glassDark:'#151825',curtainDark:'#302d3c',frame:'#272936',
        door:'#282b3a',doorPanel:'#383746',doorMat:'#493b3a',brass:'#aa825d',
        metal:'#65707b',step:'#514957',stepEdge:'#302c37',unit:'#6c6975',unitDark:'#30303a'
      },
      storage:{
        roof:'#1a2b31',roofLine:'#0c1c20',roofEdge:'#344d50',
        siding:'#334847',sidingLine:'#203431',sidingHighlight:'#4e6760',
        trim:'#3d5652',brick:'#3a2f31',brickLine:'#292125',
        glassDark:'#111d20',curtainDark:'#283532',frame:'#202e2c',
        door:'#202e2d',doorPanel:'#2d403d',doorMat:'#41392e',brass:'#98845e',
        metal:'#5d746c',step:'#455750',stepEdge:'#273832',unit:'#6a7d71',unitDark:'#2d3b35'
      },
      shopfront:{
        roof:'#162d37',roofLine:'#0d1d26',roofEdge:'#2d5260',
        siding:'#29424a',sidingLine:'#192d35',sidingHighlight:'#45646b',
        trim:'#34535b',brick:'#332a32',brickLine:'#241f29',
        glassDark:'#101d25',curtainDark:'#24343b',frame:'#1b2a32',
        door:'#1b2b33',doorPanel:'#263d46',doorMat:'#403b34',brass:'#b08e61',
        metal:'#5a7780',step:'#465b61',stepEdge:'#263941',unit:'#647d7d',unitDark:'#26383d',
        displayFrame:'#172a33',displayGlass:'#20323b',displayMullion:'#405660',
        displayCrossbar:'#344b55',displaySill:'#71828a',
        awningShadow:'#101e27',awning:'#324f58',awningStripe:'#8c555f',awningEdge:'#607a7d',
        neonSignFrame:'#101d26'
      },
      motel:{
        roof:'#202638',roofLine:'#101a27',roofEdge:'#3b4b62',
        siding:'#3a3d4b',sidingLine:'#252b37',sidingHighlight:'#55586b',
        trim:'#444b5d',brick:'#3e2b35',brickLine:'#28212d',
        glassDark:'#141b29',curtainDark:'#292f3d',frame:'#222b37',
        door:'#252b3b',doorPanel:'#333b4d',doorMat:'#493c3c',brass:'#a58b68',
        metal:'#657384',step:'#4d5665',stepEdge:'#2c3542',unit:'#6f7a86',unitDark:'#303c49',
        acShadow:'#121e2a',acFrame:'#596a7a',acFace:'#293c4b',acVent:'#8c9aa0',acSill:'#a0a8a4',
        awningShadow:'#151d2a',awning:'#3a4658',awningStripe:'#8b6b78',awningEdge:'#6b7786',
        neonSignFrame:'#141c29'
      },
      station:{
        roof:'#182d3a',roofLine:'#0e1e28',roofEdge:'#38545e',
        siding:'#344a51',sidingLine:'#20353c',sidingHighlight:'#5a7075',
        trim:'#425b63',brick:'#3d3130',brickLine:'#29302f',
        glassDark:'#142a33',glassLit:'#a9c7b9',curtainDark:'#263d43',curtainLit:'#718f8b',
        frame:'#243b43',door:'#203840',doorPanel:'#304e57',doorMat:'#594b3c',brass:'#d1ad70',
        metal:'#425860',step:'#53696a',stepEdge:'#2e4248',unit:'#627a7d',unitDark:'#2c4147',
        roofDetailShadow:'#14232c',roofDetailMetal:'#425860',roofDetailHighlight:'#82979a',
        facadeDetailShadow:'#1d303a',facadeDetailMetal:'#60767a',facadeDetailHighlight:'#9ba8a0',
        pilaster:'#718185',pilasterHighlight:'#9aa8a5',
        canopyShadow:'#14232c',canopyMetal:'#425860',canopyHighlight:'#82979a',
        canopyStripe:'#c9b17e',canopyGlassHighlight:'#9ac9c5',
        clockShadow:'#14232c',clockMetal:'#425860',clockGlass:'#224452',
        clockGlassHighlight:'#9ac9c5',clockGlow:'#f3c67a',
        boardShadow:'#14232c',boardMetal:'#425860',boardGlass:'#224452',
        boardGlassHighlight:'#9ac9c5',boardGlow:'#f3c67a',
        plaqueEdge:'#526770',plaqueFill:'#10212a',plaqueText:'#d8e5dc'
      },
      clinic:{
        roof:'#18313c',roofLine:'#0d222b',roofEdge:'#3a5963',
        siding:'#354c53',sidingLine:'#20373d',sidingHighlight:'#60777a',
        trim:'#45616a',brick:'#343b3b',brickLine:'#263233',
        glassDark:'#142831',glassLit:'#c4e0d5',curtainDark:'#294047',curtainLit:'#84aaa0',
        frame:'#233b42',door:'#203940',doorPanel:'#36565b',doorMat:'#554c3e',brass:'#d0b77e',
        metal:'#58757a',step:'#536c6c',stepEdge:'#304448',unit:'#6b8985',unitDark:'#2e4949',
        roofDetailShadow:'#122832',roofDetailMetal:'#55767b',roofDetailHighlight:'#a3c6bf',
        skylightShadow:'#122833',skylightGlass:'#285261',skylightHighlight:'#b6e4d9',skylightMullion:'#648e91',
        wallLampHousing:'#1b3039',wallLampGlow:'#f1d58f',
        lightboxEdge:'#6f9894',lightboxFill:'#102b35',lightboxGlow:'#9fe2d2',lightboxText:'#d4eee2',medicalCross:'#f4dca4',
        awningShadow:'#152b34',awning:'#496b70',awningStripe:'#b4d8c9',awningEdge:'#8eb9ad'
      },
      archive:{
        roof:'#192d3d',roofLine:'#0d1d2b',roofEdge:'#3a5366',
        siding:'#344954',sidingLine:'#20343f',sidingHighlight:'#607985',
        trim:'#465e6b',brick:'#3a3037',brickLine:'#28232d',
        glassDark:'#142934',glassLit:'#a8d1d3',curtainDark:'#29424a',curtainLit:'#83adb2',
        frame:'#243c47',door:'#203742',doorPanel:'#345260',doorMat:'#51483e',brass:'#c4aa78',
        metal:'#597681',step:'#526a70',stepEdge:'#2d454e',unit:'#6d8587',unitDark:'#30474d',
        roofDetailShadow:'#122633',roofDetailMetal:'#526f7c',roofDetailHighlight:'#9bbdc2',
        solarPanelShadow:'#112735',solarPanel:'#264958',solarPanelCell:'#6e9ba4',solarPanelHighlight:'#a7c9cb',
        facadeDetailShadow:'#1d303a',facadeDetailMetal:'#607a83',facadeDetailHighlight:'#9bb4b7',
        pilaster:'#738b90',pilasterHighlight:'#b1c3c1',
        plaqueEdge:'#66838c',plaqueFill:'#132a36',plaqueText:'#d8e7e2',
        wallLampHousing:'#1a303a',wallLampGlow:'#f0d08d'
      }
    },
    buildings: {
      styles: {
        station: {wall: '#43545c', roof: '#1d3039', window: '#a9c7b9'},
        clinic: {wall: '#46565b', roof: '#25343b', window: '#c4c29a'},
        residential: {wall: '#574f4b', roof: '#342f31', window: '#d2a47a'},
        archive: {wall: '#40525e', roof: '#20313e', window: '#a4c3c9'}
      },
      shadow: '#08141b',
      inset: '#111f27',
      innerWall: '#526168',
      roofEdge: '#718087',
      roofHighlight: '#849097',
      darkTrim: '#263943',
      trim: '#344953',
      windowFrame: '#182a33',
      windowMullion: '#344b54',
      windowCrossbar: '#314650',
      windowSill: '#829196',
      doorFrame: '#172a34',
      doorBase: '#8b9a99',
      doorInset: '#293c46',
      doorLight: '#f2c978',
      threshold: '#a6b4b2',
      step: '#b39162',
      stepShadow: '#594c3e',
      sign: '#10212a',
      signText: '#d8e5dc',
      facadeMark: '#8d9a9a',
      accent: '#e4c27b',
      unlitWindow: '#20323b',
      windowGlint: '#c1eee2',
      architecture: {
        shadow: '#14232c',
        metal: '#425860',
        highlight: '#82979a',
        glass: '#224452',
        glassHighlight: '#9ac9c5',
        solar: '#244b5a',
        pilasterShadow: '#1d303a',
        pilaster: '#718185',
        pilasterHighlight: '#9aa8a5',
        pipeShadow: '#1a2b33',
        pipe: '#60767a',
        pipeHighlight: '#9ba8a0',
        awningShadow: '#1b2d36',
        awning: '#355663',
        awningStripe: '#c9b17e',
        balconyShadow: '#1a2b34',
        balconyRail: '#263e49',
        balconyHighlight: '#849696',
        lampHousing: '#172831',
        lampGlow: '#f3c67a',
        signEdge: '#526770',
        signGlow: '#f2c978'
      }
    },
    props: {
      planter: '#334a4c',
      foliage: '#4f6b61',
      leafHighlight: '#8ca88c',
      container: '#3a4850',
      containerHighlight: '#7a8583',
      containerShadow: '#1a2830',
      vendingShadow: '#08151d',
      vendingFrame: '#263943',
      vendingBody: '#40535c',
      vendingGlass: '#153844',
      vendingPanel: '#172933',
      vendingSlot: '#0b1820',
      vendingButton: '#e3b56d',
      vendingShelf: '#718b91',
      pole: '#46535a',
      signFrame: '#263b4b',
      signLight: '#e6bd73',
      crate: '#76594b',
      crateTop: '#9b7460',
      crateShadow: '#493b38',
      markerPole: '#49575d',
      markerBase: '#2c4855',
      markerLight: '#5a9e9c',
      detail: '#34515c',
      detailHighlight: '#65898a'
    },
    relays: {
      activeFill: '#39857c',
      activeCore: '#c7ffe6'
    }
  },

  actors: {
    relay: {
      active: '#3c887f',
      inactive: '#705d40',
      activeCore: '#9af1d0',
      inactiveCore: '#f4c879',
      highlight: '#f9ffff',
      spark: '#f0c875'
    },
    kira: {
      // Kira's darker silhouette is separated from the street by a warm scarf
      // and one restrained cyan hair streak.
      shadow: '#071019',
      boots: '#111d29',
      bootHighlight: '#637581',
      trousers: '#182635',
      coatShadow: '#172431',
      coat: '#293a4b',
      coatHighlight: '#405668',
      coatEdge: '#71838e',
      coatPiping: '#5de0d8',
      scarfShadow: '#613247',
      scarf: '#a44f68',
      scarfHighlight: '#d17d86',
      skin: '#c79b85',
      face: '#e0bba1',
      faceShadow: '#936b69',
      eye: '#20212b',
      hair: '#151d2e',
      hairHighlight: '#354457',
      hairAccent: '#63ded7',
      hairAccentShadow: '#327f89',
      satchel: '#334b58',
      satchelHighlight: '#789391',
      accessory: '#efc77f'
    },
    enemies: {
      shadow: '#081118',
      huskBody: '#34444c',
      huskHead: '#5a6263',
      huskTorso: '#778580',
      huskLegs: '#222f38',
      huskEyes: '#d77b70',
      huskArms: '#7d625c',
      scoutBody: '#3b6871',
      scoutHead: '#293943',
      scoutBand: '#608c91',
      scoutMark: '#f0b96d',
      scoutLegs: '#24333c',
      scoutHighlight: '#a5d1c5'
    },
    gate: {
      frame: '#111d27',
      closedBase: '#273d49',
      openBase: '#174b4a',
      closedFace: '#415762',
      openFace: '#5ac6b2',
      openGlow: '#b5e8cf',
      closedInset: '#182b36',
      openInset: '#12363a',
      deepInset: '#0b1720',
      rivet: '#76868b',
      openLabel: '#8cf0d2',
      closedLabel: '#b9c6c9'
    }
  },

  interiors: {
    styles: {
      stationOffice: {background:'#222b32',floor:'#3b4549',wall:'#4d5453',wallPanel:'#606966',floorLine:'#626b67',header:'#26333c',title:'#e6d8b9'},
      clinicWard: {background:'#1c2931',floor:'#34434b',wall:'#485861',wallPanel:'#647681',floorLine:'#53656e',header:'#203640',title:'#c6e4e6'},
      residentialFlat: {background:'#29272a',floor:'#4a403c',wall:'#61554d',wallPanel:'#78675b',floorLine:'#76675c',header:'#3b3030',title:'#ead5b4'},
      recordsArchive: {background:'#1b2630',floor:'#303d47',wall:'#3e4d58',wallPanel:'#5b6d78',floorLine:'#485a65',header:'#1d303b',title:'#d7dfd5'}
    },
    background: '#222b32',
    floor: '#3b4549',
    wall: '#4d5453',
    wallPanel: '#606966',
    floorLine: '#626b67',
    header: '#26333c',
    title: '#e6d8b9',
    windowFrame: '#243b49',
    windowGlass: '#91a89d',
    windowDivider: '#35474f',
    desk: '#6d6053',
    deskTop: '#8e7f6a',
    deskShadow: '#4b4037',
    bench: '#52616a',
    benchTop: '#8b9997',
    furnitureShadow: '#17242a',
    bedFrame: '#4a6670',
    bedSheet: '#a5c4c2',
    bedPillow: '#d8e5dc',
    bedLeg: '#253943',
    cabinet: '#53646b',
    cabinetHighlight: '#77888a',
    cabinetShadow: '#17262d',
    cabinetHandle: '#e0bd7b',
    sofa: '#485e60',
    sofaBack: '#66817b',
    sofaSeat: '#78938a',
    sofaLeg: '#293b3e',
    tableTop: '#88745b',
    tableLeg: '#4d4035',
    shelfBacking: '#293c46',
    shelf: '#77817b',
    bookA: '#a8795f',
    bookB: '#73918e',
    bookC: '#c0a16f',
    sideboard: '#5f554b',
    sideboardPanel: '#796b5c',
    sideboardTrim: '#a48b69',
    paper: '#d1d8c9',
    paperHighlight: '#f0e6cb',
    partition: '#76868a',
    partitionShadow: '#263d45',
    rug: '#354c51',
    rugEdge: '#a17c5d',
    lootCrate: '#946c42',
    lootLid: '#c09a60',
    lootLatch: '#49382d',
    exitFrame: '#26353e',
    exitDoor: '#9c7951',
    exitLabel: '#f2d59b'
  },

  screens: {
    healthTrack: '#4c3035',
    healthFill: '#75c7b0',
    map: {
      background: '#0b1821',
      title: '#d3e7e5',
      objective: '#e8c98a',
      frameOuter: '#142832',
      frameInner: '#192f39',
      road: '#293e46',
      grid: '#263c45',
      buildingStyles: {
        station: {fill: '#465b63', edge: '#819397'},
        clinic: {fill: '#495b60', edge: '#8f9b96'},
        residential: {fill: '#5a504b', edge: '#9b8975'},
        archive: {fill: '#425964', edge: '#7e969d'}
      },
      buildingShadow: '#07141c',
      buildingInner: '#334951',
      buildingHighlight: '#52646a',
      door: '#172a33',
      doorLight: '#d3b078',
      buildingLabelPlate: '#263d47',
      buildingLabel: '#f0e6c9',
      relayActive: '#62c6a4',
      relayInactive: '#e2b66d',
      markerCenter: '#f6fff1',
      objectiveMarker: '#fff0af',
      hostile: '#c57975',
      player: '#55ded2',
      playerHighlight: '#f2fffc',
      playerLabel: '#10242a',
      exitFrame: '#1c3e43',
      exitOpen: '#6ed4bd',
      exitClosed: '#8a9d9a',
      exitInner: '#152a31',
      exitLabel: '#d9e7df',
      route: '#f0d18b',
      footer: '#132833',
      legendText: '#cfe0df',
      sectionText: '#83d4c5'
    },
    crew: {
      background: '#10212b',
      cardShadow: '#0a1821',
      cardBorder: '#29434e',
      cardBody: '#182e39',
      cardInner: '#1b3540',
      name: '#f3d49b',
      role: '#a7bdc2',
      stats: '#c8d7d8',
      hpText: '#83d9cb',
      footnote: '#9fc7c9'
    },
    journal: {
      background: '#10212b',
      title: '#d9e9e9',
      panel: '#1a303b',
      chapter: '#e4c98f',
      questPanel: '#203945',
      body: '#d3e0df',
      completed: '#83d4c5',
      objective: '#cad9da',
      muted: '#9fc6c7',
      bullet: '#79c8c0'
    },
    battle: {
      background: '#111f2b',
      skyline: '#1c333d',
      skylineTrim: '#29414a',
      floor: '#1a2d34',
      floorDetail: '#34515a',
      cardShadow: '#0c1b25',
      cardPanel: '#1b303b',
      title: '#ebdfc0',
      muted: '#91abb4',
      enemyHealth: '#d47978',
      body: '#cbdada',
      character: '#eddfbf',
      playerHealthText: '#a5ded1',
      detail: '#9eb8c0'
    },
    event: {
      background: '#091720',
      skyline: '#1b3039',
      floor: '#132b31',
      gateFrame: '#29545a',
      gateGlow: '#a0d9c1',
      gateInner: '#0e292e',
      gateAccent: '#e3c17a',
      title: '#edd69d',
      subtitle: '#b8d2cc'
    }
  }
});

export const MATERIALS = freeze({
  asphalt: {
    base: PALETTE.asphalt, shadow: PALETTE.asphaltShadow,
    highlight: PALETTE.asphaltHighlight, grit: PALETTE.asphaltGrit,
    grainColors: [PALETTE.asphaltHighlight, PALETTE.asphaltGrit, PALETTE.asphaltShadow],
    grainSpacing: 7, grainDensity: 0.2, grainOpacity: 0.16, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.16,
    reflectivity: 0.2, roughness: 0.9
  },
  pavement: {
    base: PALETTE.pavement, highlight: PALETTE.pavementHighlight, shadow: PALETTE.shadow,
    grainColors: [PALETTE.pavementHighlight, PALETTE.pavement, PALETTE.shadow],
    grainSpacing: 7, grainDensity: 0.17, grainOpacity: 0.14, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.05,
    reflectivity: 0.12, roughness: 0.94
  },
  concrete: {
    base: PALETTE.exterior.ground.base, shadow: PALETTE.exterior.ground.debris,
    highlight: PALETTE.exterior.ground.textureMarks[1],
    grainColors: [PALETTE.exterior.ground.textureMarks[1], PALETTE.exterior.ground.debris],
    grainSpacing: 8, grainDensity: 0.18, grainOpacity: 0.15, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.035,
    reflectivity: 0.07, roughness: 0.98
  },
  facade: {
    base: PALETTE.facade, shadow: PALETTE.facadeShadow,
    highlight: PALETTE.facadeHighlight, trim: PALETTE.metal,
    grainColors: [PALETTE.facadeHighlight, PALETTE.facadeShadow],
    grainSpacing: 8, grainDensity: 0.13, grainOpacity: 0.12, grainMaxLength: 2,
    sheenColor: PALETTE.metal, sheenOpacity: 0.035,
    reflectivity: 0.1, roughness: 0.91
  },
  glass: {
    base: PALETTE.glass, reflection: PALETTE.glassReflection,
    coolLight: PALETTE.windowCool, warmLight: PALETTE.windowWarm,
    grainColors: [PALETTE.glassReflection],
    grainSpacing: 9, grainDensity: 0.035, grainOpacity: 0.07, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.28,
    reflectivity: 0.78, roughness: 0.2
  },
  metal: {
    base: PALETTE.metal, shadow: PALETTE.asphaltShadow, highlight: PALETTE.pavementHighlight,
    grainColors: [PALETTE.pavementHighlight, PALETTE.asphaltShadow],
    grainSpacing: 6, grainDensity: 0.12, grainOpacity: 0.12, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.13,
    reflectivity: 0.58, roughness: 0.38
  },
  polishedConcrete: {
    base: PALETTE.pavement, shadow: PALETTE.shadow, highlight: PALETTE.pavementHighlight,
    grainColors: [PALETTE.pavementHighlight, PALETTE.pavement],
    grainSpacing: 8, grainDensity: 0.12, grainOpacity: 0.11, grainMaxLength: 2,
    sheenColor: PALETTE.glassReflection, sheenOpacity: 0.08,
    reflectivity: 0.26, roughness: 0.56
  },
  interiorTile: {
    base: PALETTE.interiors.floor, shadow: PALETTE.interiors.deskShadow,
    highlight: PALETTE.interiors.floorLine,
    grainColors: [PALETTE.interiors.floorLine, PALETTE.interiors.deskShadow],
    grainSpacing: 8, grainDensity: 0.1, grainOpacity: 0.1, grainMaxLength: 2,
    sheenColor: PALETTE.windowWarm, sheenOpacity: 0.07,
    reflectivity: 0.2, roughness: 0.68
  },
  timber: {
    base: PALETTE.interiors.desk, shadow: PALETTE.interiors.deskShadow,
    highlight: PALETTE.interiors.deskTop,
    grainColors: [PALETTE.interiors.deskTop, PALETTE.interiors.deskShadow],
    grainSpacing: 9, grainDensity: 0.16, grainOpacity: 0.13, grainMaxLength: 4,
    sheenColor: PALETTE.interiors.paperHighlight, sheenOpacity: 0.035,
    reflectivity: 0.07, roughness: 0.88
  }
});

export const LIGHTING = freeze({
  ambientOpacity: 0.22,
  accentOpacity: 0.9,
  glowRadius: {tight: 2, local: 5, broad: 10}
});

export const RENDER_THEME = freeze({
  id: 'neon-noir',
  palette: PALETTE,
  materials: MATERIALS,
  lighting: LIGHTING
});

// Convert a 3- or 6-digit hex colour into a clamped CSS rgba() value.
export function rgba(hex, alpha = 1) {
  if (typeof hex !== 'string') throw new TypeError('Colour must be a hex string.');
  let digits = hex.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(digits)) {
    throw new TypeError('Expected a 3- or 6-digit hex colour.');
  }
  if (digits.length === 3) digits = digits.split('').map(channel => channel + channel).join('');
  const opacity = Number(alpha);
  if (!Number.isFinite(opacity)) throw new TypeError('Alpha must be a finite number.');
  const channels = [0, 2, 4].map(index => parseInt(digits.slice(index, index + 2), 16));
  const clampedAlpha = Math.round(Math.max(0, Math.min(1, opacity)) * 1000) / 1000;
  return 'rgba(' + channels.join(', ') + ', ' + clampedAlpha + ')';
}


// Resolve a semantic palette path (for example "exterior.rain") without allowing
// renderer/data modules to introduce their own colour literals.
export function paletteColor(path, fallback = null) {
  if (typeof path !== 'string' || !path.trim()) return fallback;
  const value = path.split('.').reduce((current, key) =>
    current && typeof current === 'object' ? current[key] : undefined, PALETTE);
  return typeof value === 'string' ? value : fallback;
}
