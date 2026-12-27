// Génère les données et les traductions de l'app mobile à partir de l'app web v1.5.1.
import fs from 'node:fs';
const [,, htmlPath, outDir] = process.argv;
const src = fs.readFileSync(htmlPath, 'utf8');
const js = src.slice(src.indexOf('const RAW='), src.indexOf('// Réglages (gardés'));
const { D, CITIES, SANS } = new Function("const JP='Asia/Tokyo';" + js.replace(/^const \$=.*$/m, '') + ';return {D,CITIES,SANS:[...SANS_MEMBRE]};')();
const mdSrc = src.slice(src.indexOf('const MD={'), src.indexOf('const M=()=>'));
const MD = new Function(mdSrc + ';return MD;')();
const LANGS = ['fr', 'en', 'es', 'ja', 'ko'];

// --- Villes
const xyStr = src.match(/const XY=Object\.fromEntries\('([^']+)'/)[1];
const coords = Object.fromEntries(xyStr.split(' ').map(e => { const [i, v] = e.split(':'); return [i, v.split(',').map(Number)]; }));
// Pays absents du comptage elohim.net du 17/12/2026 mais où des membres sont confirmés par Stéphane.
// 27/12/2026 : Émirats arabes unis (membres à Dubaï et Abou Dhabi).
const MEMBRES_CONFIRMES = new Set(['AE']);
const sans = new Set(SANS.filter(code => !MEMBRES_CONFIRMES.has(code)));
const cities = CITIES.map(c => ({
  id: c[0], country: c[1], timeZone: c[2],
  names: Object.fromEntries(LANGS.map((l, i) => [l, c[3 + i]])),
  ...(coords[c[0]] ? { lat: coords[c[0]][0], lon: coords[c[0]][1] } : {}),
  hasMembers: !sans.has(c[1]) || c[2] === 'Asia/Tokyo',
}));
const missing = cities.filter(c => c.lat === undefined).map(c => c.id);
if (missing.length) console.error('Sans coordonnées :', missing.join(' '));
fs.mkdirSync(outDir + '/src/data', { recursive: true });
fs.writeFileSync(outDir + '/src/data/cities.json', JSON.stringify(cities, null, 2) + '\n');

// --- Pays (noms dans chaque langue, calculés une fois ici : Hermes n'a pas Intl.DisplayNames)
const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ja: 'ja-JP', ko: 'ko-KR' };
const codes = [...new Set(cities.map(c => c.country))].sort();
const countries = Object.fromEntries(codes.map(code => [code, Object.fromEntries(LANGS.map(l => [l, new Intl.DisplayNames([LOC[l]], { type: 'region' }).of(code)]))]));
fs.writeFileSync(outDir + '/src/data/countries.json', JSON.stringify(countries, null, 2) + '\n');

// --- Carte du monde
const land = src.match(/<path class="terre2" d="([^"]+)"/)[1];
fs.writeFileSync(outDir + '/src/data/worldMap.ts',
  '/** Contour des terres (projection équirectangulaire, 1000 × 500), repris de l\'app web. */\n' +
  `export const WORLD_LAND_PATH =\n  '${land}';\n`);

// --- Traductions
const ph = (s, map) => s.replace(/\{(\w)\}/g, (_, k) => `{{${map[k] ?? k}}}`);
const P = { h: 'time', d: 'date', v: 'city', n: 'count', m: 'minutes', t: 'countdown', c: 'cities' };
const K = { // ancienne clé -> [chemin, renommage spécifique des variables]
  nav0: 'tabs.japan', navD: 'tabs.live', nav1: 'tabs.myContact', nav2: 'tabs.world', nav3: 'tabs.settings',
  jour: 'home.day', suf: 'home.hourSuffix', japon: 'home.japan', s1: 'home.subtitle', s2: 'home.reference',
  chez: 'home.atYourPlace', chezV: 'home.atCity', liveRael: 'home.nowWithRael', fin1: 'home.footerLine1', fin2: 'home.footerLine2',
  annT: 'home.anniversaryTitle', annM: ['home.anniversaryText', { n: 'years' }], decouvrir: 'home.discoverMessage',
  partager: 'share.title', story: 'share.story', carre: 'share.square', shareBtn: 'share.share', shareTxt: 'share.message',
  dirH: 'live.title', dirLead: 'live.lead', enContact: 'live.inContactNow', aucunLive: 'live.nobodyNow', prochains: 'live.upcoming',
  chezToiA: 'live.yourTime', encore: 'live.remaining', rejouer: 'live.replay', stopSim: 'live.backToLive', simL: 'live.clock',
  direct: 'live.badgeLive', replay: 'live.badgeReplay', legNx: 'live.legend',
  moiH: 'myContact.title', moiLead: 'myContact.lead', moiJp: 'myContact.japanAtThatMoment', ville: 'myContact.myCity',
  auto: 'myContact.automatic', autoV: 'myContact.automaticCity', live: 'myContact.itsTime',
  mondeH: 'world.title', mondeLead: 'world.lead', vague: 'world.tabWave', vjp: 'world.tabJapan', q: 'world.search',
  colV: 'world.legendWave', colVV: 'world.legendWaveCity', colJ: 'world.legendJapan', nowLive: 'world.nowLive',
  nowNext: 'world.nowNext', autres: 'world.andOthers', enCours: 'world.ongoing', vide: 'world.empty',
  rapH: 'settings.title', rapLead: 'settings.lead', langue: 'settings.language', oLocal: 'settings.myContact',
  oLocalS: 'settings.myContactHint', oJp: 'settings.withRael', oJpS: 'settings.withRaelHint', oPays: 'settings.countries',
  oPaysS: 'settings.countriesHint', aucune: 'settings.noCity', ajout: 'settings.addCity', prev: 'settings.notifyMe',
  aucunRappel: 'settings.noReminder', oPlan: 'settings.planetary', oPlanS: 'settings.planetaryHint', note: 'notifications.intro',
  pushOff: 'notifications.disable', pushOn: 'notifications.enable', pushRefus: 'notifications.denied', pushErr: 'notifications.error',
  avecRael: 'notifications.withRael', nMoment: ['notifications.itsTime', { t: 'title' }], nAvant: ['notifications.soon', { t: 'title', m: 'delay' }],
  nAvantM: 'notifications.soonBody', nLocalM: 'notifications.localBody', nJpM: 'notifications.japanBody', nVilleM: 'notifications.cityBody',
  fermer: 'common.close', rael: 'common.rael', veille: 'time.dayBefore', lend: 'time.dayAfter',
  plTag: 'planetary.tag', plH: 'planetary.title', plLead: 'planetary.lead', plLeadD: 'planetary.leadLive', plChez: 'planetary.atYourPlace',
  plJp: 'planetary.japanTime', plLive: 'planetary.now', plLiveD: 'planetary.nowLive', plInv: 'planetary.invite',
  plMsg: 'planetary.inviteMessage', plMsgD: 'planetary.inviteMessageLive', plCopie: 'planetary.copied', plM: 'planetary.notificationBody',
  plMD: 'planetary.notificationBodyLive', plVoir: 'planetary.watchLive', plSem: 'planetary.thisSunday',
};
// Textes propres à l'app mobile (notifications natives, plus besoin d'installer depuis le navigateur)
const EXTRA = {
  fr: { 'notifications.enabled': 'Notifications activées : elles arrivent même quand l’app est fermée.', 'notifications.openSettings': 'Ouvrir les réglages du téléphone', 'settings.upcomingReminders': 'Tes prochains rappels', 'common.version': 'Version {{version}}' },
  en: { 'notifications.enabled': 'Notifications are on: they arrive even when the app is closed.', 'notifications.openSettings': 'Open phone settings', 'settings.upcomingReminders': 'Your next reminders', 'common.version': 'Version {{version}}' },
  es: { 'notifications.enabled': 'Notificaciones activadas: llegan incluso con la app cerrada.', 'notifications.openSettings': 'Abrir los ajustes del teléfono', 'settings.upcomingReminders': 'Tus próximos recordatorios', 'common.version': 'Versión {{version}}' },
  ja: { 'notifications.enabled': '通知はオンです。アプリを閉じていても届きます。', 'notifications.openSettings': '端末の設定を開く', 'settings.upcomingReminders': '次のリマインダー', 'common.version': 'バージョン {{version}}' },
  ko: { 'notifications.enabled': '알림이 켜져 있습니다. 앱을 닫아도 도착합니다.', 'notifications.openSettings': '휴대폰 설정 열기', 'settings.upcomingReminders': '다음 알림', 'common.version': '버전 {{version}}' },
};
const FMT = { // fonctions de l'app web transformées en modèles
  fr: { sep: 'h', oneHour: '1 h', minutes: '{{count}} min', d: 'dans {{days}} j {{hours}} h {{minutes}} min', h: 'dans {{hours}} h {{minutes}} min {{seconds}} s', m: 'dans {{minutes}} min {{seconds}} s' },
  en: { sep: ':', oneHour: '1 h', minutes: '{{count}} min', d: 'in {{days}} d {{hours}} h {{minutes}} min', h: 'in {{hours}} h {{minutes}} min {{seconds}} s', m: 'in {{minutes}} min {{seconds}} s' },
  es: { sep: ':', oneHour: '1 h', minutes: '{{count}} min', d: 'en {{days}} d {{hours}} h {{minutes}} min', h: 'en {{hours}} h {{minutes}} min {{seconds}} s', m: 'en {{minutes}} min {{seconds}} s' },
  ja: { sep: ':', oneHour: '1時間', minutes: '{{count}}分', d: 'あと{{days}}日{{hours}}時間{{minutes}}分', h: 'あと{{hours}}時間{{minutes}}分{{seconds}}秒', m: 'あと{{minutes}}分{{seconds}}秒' },
  ko: { sep: ':', oneHour: '1시간', minutes: '{{count}}분', d: '{{days}}일 {{hours}}시간 {{minutes}}분 후', h: '{{hours}}시간 {{minutes}}분 {{seconds}}초 후', m: '{{minutes}}분 {{seconds}}초 후' },
};
const set = (o, path, v) => { const ks = path.split('.'); let x = o; for (const k of ks.slice(0, -1)) x = x[k] ??= {}; x[ks.at(-1)] = v; };
// Vérification des modèles : ils doivent donner exactement les textes de l'app web
for (const l of LANGS) {
  const f = FMT[l], r = (s, o) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => o[k]), pad = n => String(n).padStart(2, '0');
  const ok = D[l].cd(2, 3, 4, 5) === r(f.d, { days: 2, hours: 3, minutes: pad(4) }) && D[l].cd(0, 3, 4, 5) === r(f.h, { hours: 3, minutes: pad(4), seconds: pad(5) })
    && D[l].cd(0, 0, 4, 5) === r(f.m, { minutes: 4, seconds: pad(5) }) && D[l].hm(9, 5) === '09' + f.sep + '05' && D[l].min(60) === f.oneHour && D[l].min(5) === r(f.minutes, { count: 5 });
  if (!ok) throw new Error('Modèles de temps différents pour ' + l);
}
for (const l of LANGS) {
  const out = {};
  for (const [old, spec] of Object.entries(K)) {
    const [path, extra] = Array.isArray(spec) ? spec : [spec, {}];
    if (typeof D[l][old] !== 'string') throw new Error(`${l}.${old} manquant`);
    set(out, path, ph(D[l][old], { ...P, ...extra }));
  }
  for (const [p, v] of Object.entries(EXTRA[l])) set(out, p, v);
  const av = D[l].av; [0, 5, 10, 15, 30, 60].forEach((m, i) => set(out, `settings.advance.m${m}`, av[i]));
  const f = FMT[l];
  set(out, 'time.separator', f.sep); set(out, 'time.oneHour', f.oneHour); set(out, 'time.minutes', f.minutes);
  set(out, 'time.countdown.days', f.d); set(out, 'time.countdown.hours', f.h); set(out, 'time.countdown.minutes', f.m);
  const m = MD[l];
  for (const [k, v] of Object.entries({ enter: m.go, settle: m.install, inContact: m.contact, finished: m.fin, back: m.finB, title: m.titre, duration: m.duree, durationHint: m.dureeS, start: m.debut, minutes: m.min.replace('{n}', '{{count}}'), keepAwake: m.ecran, keepAwakeHint: m.ecranS }))
    set(out, `meditation.${k}`, v);
  fs.mkdirSync(outDir + '/src/i18n/locales', { recursive: true });
  fs.writeFileSync(`${outDir}/src/i18n/locales/${l}.json`, JSON.stringify(out, null, 2) + '\n');
}
console.log('OK', cities.length, 'villes,', codes.length, 'pays');
