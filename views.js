// The five extra screens. They live in the same page as the voice, so the microphone never stops.
// LOGIC-START
const VIEWS = { local: /로컬(?:\s*인텔)?|동네(?:\s*소식)?|local(?: intel)?/, system: /시스템(?:\s*상태)?|system/, brain: /브레인|브래인|브레인\s*맵|지식\s*구체|brain/, daily: /데일리(?:\s*브리핑)?|일정|오늘\s*일정|daily/, globe: /지구본?|3d\s*지구본?|globe/, stock: /주식(?:\s*시장)?|증시|증권|stocks?|stock market/, '': /컨트롤\s*룸|메인(?:\s*화면)?|처음\s*화면|홈|control room|home/ };
const topicOf = text => text.split(/\s+/).filter(w => !/^(오늘의?|지금|현재|최신|최근|주요|요즘|새로운|무슨|한국의?|국내|뉴스|소식|today'?s?|latest|top|the|korean?|news)$/i.test(w)).join(' ').replace(/(에 대한|의|관련)$/, '').trim();
// said on its own, such a word asks for nothing new
const isFiller = text => /^(please|ok|okay|yes|yeah|no|thanks?|thank you|hello|hi|네|예|응|어|아니요?|그래|고마워요?|안녕(하세요)?|부탁해)[\s.,!?]*$/i.test(text.trim());
const USA = { 애플: 'NASDAQ:AAPL', 엔비디아: 'NASDAQ:NVDA', 테슬라: 'NASDAQ:TSLA', 마이크로소프트: 'NASDAQ:MSFT', 구글: 'NASDAQ:GOOGL', 아마존: 'NASDAQ:AMZN', 메타: 'NASDAQ:META', 넷플릭스: 'NASDAQ:NFLX' };
const KOREA = { 삼성전자: '005930', SK하이닉스: '000660', LG에너지솔루션: '373220', 현대차: '005380', 기아: '000270', NAVER: '035420', 카카오: '035720', 셀트리온: '068270' };
const koreaStock = name => { const code = KOREA[Object.keys(KOREA).find(k => k.toLowerCase() === name.toLowerCase())]; return code ? 'https://finance.naver.com/item/main.naver?code=' + code : 'https://search.naver.com/search.naver?query=' + encodeURIComponent(name + ' 주가'); };
function viewCommand(text) {
  const t = text.toLowerCase().replace(/[\s.,!?]+$/, '').replace(/^(?:(?:야|자|저기|ok|okay|hey|now)[\s,]+)+/, '').replace(/^(?:can|could|would) you (?:please |just )*/, '').replace(/^(please|show me|go to|open)( the)? /, 'open ');
  if (/^(오늘\s*)?브리핑\s*(좀\s*)?(해|읽어|들려|시작해?|재생해?)?\s*(줘|주세요|줄래)?$|^(open )?(daily )?briefing$|^brief me$/.test(t)) return { type: 'briefing' };
  const town = t.match(/^(?:내\s*)?(?:도시|지역)(?:\s*목록)?에(서)?\s+(.+?)\s*(?:을|를|좀|도)?\s*(추가|넣어|저장|빼|지워|삭제|제거)/) || t.match(/^(.+?)\s*(?:을|를|은|는|도)?\s*(?:내\s*)?(?:도시|지역)(?:\s*목록)?에(서)?\s*(?:좀\s*)?(추가|넣어|저장|빼|지워|삭제|제거)/)?.map((v, i, m) => m[[0, 2, 1, 3][i]]);
  if (town) return { type: 'city', name: town[2], add: /추가|넣어|저장/.test(town[3]) };
  const share = t.match(/^(\S+(?:\s\S+)?)\s*(?:주가|주식)(?:는|은|가|이|를|을)?\s*(?:좀\s*)?(?:차트\s*)?(?:얼마|알려|보여|어때|어떠|열어|찾아|띄워|봐).*$/);
  if (share && !/^(한국|국내|미국|해외|오늘의?|지금|요즘|내)$/.test(share[1])) { const symbol = USA[share[1]]; return symbol ? { type: 'stock', symbol } : { type: 'open', name: 'naver', url: koreaStock(share[1]) }; }
  if (/^(?:한국|국내|미국|해외|오늘의?|지금|요즘)\s*(?:주식|증시)\s*(?:시장)?(?:는|은|가|이|를|을)?\s*(?:상황|좀)?\s*(?:알려|보여|어때|어떠|열어).*$/.test(t)) return { type: 'view', view: 'stock' };
  const ride = t.match(/대중\s*교통|교통\s*(?=상황|상태)|지하철|전철|버스|트램|스트리트카|\bttc\b|subway|public transit|\btransit\b|\bbus(?:es)?\b|streetcar/);
  if (ride && /상황|상태|운행|다니|다녀|지연|연착|늦|멈췄|고장|정상|파업|어때|어떠|어떤|어떻게\s*(?:돼|되)|status|delay|running|\bhow\b|late/.test(t) && !/정류장|뉴스|유튜브|네이버|구글|지도|news|youtube|google|stop\b/.test(t)) {
    const before = t.slice(0, ride.index).split(/\s+/).map(w => w.replace(/(의|은|는|에서|에)$/, '')).filter(w => /[가-힣]/.test(w) && !/^(오늘|지금|현재|여기|우리|동네|시내|요즘|혹시|그럼|지역)$/.test(w));
    return { type: 'transit', place: before.pop() || t.match(/\bin ([a-z][a-z ]*?)(?: (?:today|now|right now))?$/)?.[1] || '' };
  }
  if (/^(close|exit|leave)( the| this)* (page|screen|window|tab)$|^(이|지금|현재)?\s*(페이지|화면|창)\s*(을|를|좀)?\s*(닫아|꺼|나가)/.test(t)) return { type: 'close' };
  if (/(5|오)\s*대호|great lakes/.test(t) && /보여|보자|열어|가|찾아|어디|show|open|go|where/.test(t)) return { type: 'view', view: 'globe', lakes: true };
  const sky = !/지도|유튜브|네이버|구글|youtube|naver|google|뉴스|news/.test(t) && t.match(/^(?:지구본에서?\s*)?(.*?위성|스타링크|starlink|원웹|oneweb|카이퍼|gps|갈릴레오|베이더우|글로나스|톈궁|텐궁|천궁|(?:국제\s*|중국\s*)?우주\s*정거장|허블(?:\s*망원경)?|천리안\S*|아리랑\S*|무궁화\S*)\s*(?:들|만)?\s*(?:을|를|은|는|이|가|좀|도)?\s*(?:다|전부|모두|화면에|지금)?\s*(보여|보이게|켜|띄워|띠워|찾아|어디|표시|꺼|끄|숨겨|안\s*보이게|지워|없애)/);
  if (sky) return { type: 'sat', name: sky[1].trim(), on: !/꺼|끄|숨겨|안|지워|없애/.test(sky[2]) };
  const paper = !/유튜브|네이버|구글|youtube|naver|google/.test(t) && (t.match(/^(.*?)\s*(?:뉴스|헤드라인)\s*(?:를|은|는|가|좀)?\s*(?:(?:뭐|뭔|무슨|어때|알려|읽어|들려|보여|있|틀어|켜|요약|정리|말해|브리핑).*)?$/) || t.match(/^(?:what(?:'s| is|s) |tell me |read |give me |open |any )?(?:me )?(?:the )?(.*?)\s*news(?: today)?$/));
  if (paper && !/번째?$|^그|첫/.test(paper[1].trim())) return { type: 'news', topic: topicOf(paper[1]) };
  for (const [view, name] of Object.entries(VIEWS)) {
    const n = '(?:' + name.source + ')';
    if (new RegExp('^' + n + '\\s*(?:화면|페이지|탭|창)?\\s*(?:좀\\s*)?(?:으로|로|을|를|좀)?\\s*(?:열어|보여|띄워|켜|이동(?:해)?|가|돌아가)\\s*(?:줘|줘요|줘봐|주세요|줄래|봐|자|달라.*)?$|^open ' + n + '(?: screen| page)?$').test(t)) return { type: 'view', view };
  }
  return null;
}
const SATGROUPS = [
  { id: 'station', name: '우주정거장', color: '#f8fafc', has: s => s.id === 25544 || s.id === 48274, also: /정거장|station/ },
  { id: 'korea', name: '한국 위성', color: '#f472b6', has: s => /KOMPSAT|KOREASAT|GEO-KOMPSAT|^GK-?2|ANASIS|CAS500|NEXTSAT|^COMS 1/.test(s.name), also: /한국|우리나라|korea/ },
  { id: 'starlink', name: '스타링크', color: '#38bdf8', has: s => s.name.startsWith('STARLINK'), also: /starlink/ },
  { id: 'gps', name: 'GPS·내비게이션', color: '#facc15', has: s => /^NAVSTAR|GALILEO|^BEIDOU|GLONASS/.test(s.name), also: /gps|내비|갈릴레오|베이더우|글로나스/ },
  { id: 'weather', name: '기상 위성', color: '#34d399', has: s => /^NOAA|GOES|HIMAWARI|^METEOR-|^METOP|METEOSAT|^FENGYUN/.test(s.name), also: /기상|날씨|weather/ },
  { id: 'oneweb', name: '원웹', color: '#a78bfa', has: s => s.name.startsWith('ONEWEB'), also: /oneweb/ },
  { id: 'kuiper', name: '카이퍼(아마존)', color: '#fb923c', has: s => s.name.startsWith('KUIPER'), also: /카이퍼|아마존|kuiper/ },
  { id: 'rest', name: '그 밖의 위성', color: '#94a3b8', has: () => true, also: /그\s*밖|나머지|기타/ },
];
const SATNAMES = { 25544: '국제우주정거장 ISS', 48274: '톈궁 (중국 우주정거장)', 20580: '허블 망원경', 43823: '천리안 2A', 61910: '무궁화 6A' };
// Korean words people use, turned into the names in the catalogue
function findSats(all, words) {
  let q = words.toLowerCase().trim(); if (!q) return [];
  for (const [ko, en] of [[/(중국\s*)?톈궁|텐궁|천궁|중국\s*우주\s*정거장/, 'tianhe'], [/(국제\s*)?우주\s*정거장/, 'iss (zarya'], [/천리안/, 'geo-kompsat'], [/아리랑/, 'arirang'], [/무궁화/, 'koreasat'], [/허블(\s*망원경)?/, 'hst'], [/스타링크/, 'starlink'], [/지피에스|gps/, 'navstar'], [/갈릴레오/, 'galileo'], [/베이더우/, 'beidou'], [/글로나스/, 'glonass'], [/원웹/, 'oneweb'], [/카이퍼/, 'kuiper'], [/차세대\s*소형/, 'nextsat'], [/위성/, '']]) q = q.replace(ko, en);
  const parts = q.split(/[\s-]+/).filter(Boolean); if (!parts.length) return [];
  return all.filter(s => { const n = (s.name + ' ' + (SATNAMES[s.id] || '') + ' ' + s.id).toLowerCase(); return parts.every(p => n.includes(p)); });
}
// Where a satellite is now, from CelesTrak orbit elements.
// shortcut: two-body motion plus the main J2 drift, tens of km off for fresh elements; use SGP4 if it must be exact
function satelliteAt(gp, date) {
  const rad = Math.PI / 180, turn = 2 * Math.PI, days = (date - new Date(gp.EPOCH + 'Z')) / 864e5, n = gp.MEAN_MOTION * turn, e = gp.ECCENTRICITY, i = gp.INCLINATION * rad;
  const a = Math.cbrt(398600.4418 / (n / 86400) ** 2), drift = 1.5 * 0.00108263 * (6378.137 / (a * (1 - e * e))) ** 2 * n;
  const node = gp.RA_OF_ASC_NODE * rad - drift * Math.cos(i) * days, peri = gp.ARG_OF_PERICENTER * rad + drift * (2 - 2.5 * Math.sin(i) ** 2) * days;
  const M = gp.MEAN_ANOMALY * rad + n * days + turn * gp.MEAN_MOTION_DOT * days * days;
  let E = M;
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const r = a * (1 - e * Math.cos(E)), u = peri + Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e);
  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(i)), y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(i)), z = r * Math.sin(u) * Math.sin(i);
  const sidereal = (280.46061837 + 360.98564736629 * (date / 864e5 - 10957.5)) * rad;
  const lon = Math.atan2(y, x) - sidereal;
  return { lat: Math.asin(z / r) / rad, lon: Math.atan2(Math.sin(lon), Math.cos(lon)) / rad, alt: r - 6371 };
}
const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const minutesOf = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
// due within ten minutes of its time, once a day; later than that it is skipped, not run at a strange hour
function isDue(time, last, now) {
  const late = now.getHours() * 60 + now.getMinutes() - minutesOf(time);
  return late >= 0 && late < 10 && last !== dayOf(now);
}
// "2026-12-29 19:40 나: question / 도로시: answer"
function splitNote(line) {
  const m = line.match(/^(\S+) (\d\d:\d\d) ([^:]{1,10}): ([\s\S]*?)(?: \/ 도로시: ([\s\S]*))?$/);
  return m ? { line, day: m[1], time: m[2], who: m[3], text: m[4], reply: m[5] || '' } : { line, day: line.slice(0, 10), time: '', who: '기록', text: line, reply: '' };
}
// pairs of notes that talk about the same thing: a [[link]], or enough shared letter pairs
function noteLinks(items) {
  const pairs = items.map(n => new Set((n.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).flatMap(w => [...w].slice(1).map((ch, i) => w[i] + ch)))), links = [];
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    let same = 0;
    for (const p of pairs[a]) if (pairs[b].has(p)) same++;
    const named = (from, to) => [...from.text.matchAll(/\[\[(.+?)\]\]/g)].some(m => to.text.includes(m[1]));
    if (named(items[a], items[b]) || named(items[b], items[a]) || same >= 2 && same / Math.min(pairs[a].size, pairs[b].size) >= 0.4) links.push([a, b]);
  }
  return links;
}
// Mail, calendar and research go to Muse. What can be done here stays here, unless Muse is named.
// "뮤즈한테 ○○ 물어봐" anywhere in the sentence: what to ask, or whether it points at the sentence before ("이거 뮤즈한테 시켜 줘")
function museRequest(text) {
  const name = /^\s*(?:뮤즈|무즈|뮤스|muse\b)(?:한테|에게|보고|더러|이랑|랑|야|아|에|로)?|(?:뮤즈|무즈|뮤스)\s*(?:한테|에게|보고|더러|이랑|랑)|\b(?:ask|tell) muse\b(?: to| about)?/i;
  if (!name.test(text)) return null;
  const rest = text.replace(name, ' ').replace(/[\s.,!?]+$/, '').replace(/\s*(?:좀\s*)?(?:물어\s*봐|물어보|시켜|부탁해|부탁|전해|보내|넘겨|연결해|말해|얘기해|이야기해)\s*(?:달라고|달라|줘요|줘봐|줘|주세요|줄래|봐)?$/, '').replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim();
  const points = /^(?:이거|이걸|그거|그걸|저거|방금\s*(?:거|걸|말한\s*거)?|this|that|it)?(?:\s*(?:좀|도|뭐|할\s*말\s*있어))*$/i;
  return points.test(rest) ? { text: '', refers: /이거|이걸|그거|그걸|저거|방금|this|that|\bit\b/i.test(rest) } : { text: rest };
}
function forMuse(text, local) {
  if (!/메일|편지함|받은\s*편지|캘린더|달력|스케줄|일정|약속|미팅|회의|조사|리서치|알아봐|알아보|비교해|정리해|요약|보고서|분석해|드라이브|\b(e-?mails?|calendar|schedule|appointments?|meetings?|research|investigate|summari[sz]e|report|analy[sz]e)\b/i.test(text)) return false;
  // "메일 찾아 줘" would otherwise be a plain Google search, and "오후 일정 알려 줘" looks like a timer without minutes
  const guess = local?.type === 'say' || local?.type === 'open' && local.name === 'google' && local.url.includes('/search') && !/구글|google/i.test(text);
  return !local || guess;
}
// The first waiting request that has an answer file with the same number.
function findAnswer({ waiting, answers }) {
  const read = text => { try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }; // half-synced file: next time
  const files = answers.map(read);
  for (const asked of waiting.map(read)) {
    const file = asked.id && files.find(f => String(f.id) === String(asked.id)); if (!file) continue;
    const said = ['answer', 'response', 'reply', 'result', 'text', 'content', 'message'].map(k => file[k]).find(v => v && (typeof v !== 'string' || v.trim()));
    if (said) return { id: String(asked.id), time: asked.time || '', request: asked.request || '', answer: typeof said === 'string' ? said.trim() : JSON.stringify(said) };
  }
  return null;
}
// What the model may do itself: it answers with one ACTION line, and only the lines below are carried out.
const ACTIONS = `You choose what a voice assistant app does with what its user just said. You never talk to the user. Output exactly one line: the ACTION line that fits, in whatever words or spelling it was said (speech recognition makes mistakes), or CHAT. Keep topics, places and texts in the user's own language.
ACTION news <topic, or nothing for top headlines>
ACTION view <brain|system|local|daily|globe|stock|main> (stock = share prices and market news, brain = saved notes as a graph, system = computer load, local = neighbourhood, daily = schedule and memo, globe = 3D earth and satellites, main = home)
ACTION map <place, or nothing>
ACTION closemap (only if the user mentions the map)
ACTION sat <satellite or group to show on the globe, such as 스타링크, GPS, 우주정거장>
ACTION weather <place>
ACTION tomorrow <place> (tomorrow's weather)
ACTION near <맛집|카페|정류장|역|주유소|병원|약국|편의점> <place, or nothing> (mark such places on the map)
ACTION transit <place> (are buses, subways or trains running normally there, delays)
ACTION briefing
ACTION timer <minutes>
ACTION cancel (all timers)
ACTION todo <text to add>
ACTION todos (what is left to do)
ACTION open <youtube|naver|google|gmail|netflix|instagram>
ACTION youtube <what to play or find there>
ACTION google <what to search on the web>
ACTION muse (reading or checking mail or letters, calendar, meetings, or research that needs live information or several steps)
CHAT (a question to answer, small talk, thanks, more about something just said, or anything not listed, such as opening other programs, buying or calling)

Examples:
"3분만 재줘" -> ACTION timer 3
"우유 사는 거 까먹지 않게 적어놔" -> ACTION todo 우유 사기
"세상에 무슨 일 있어?" -> ACTION news
"신나는 노래 듣고 싶다" -> ACTION youtube 신나는 노래
"편지 온 거 급한 거 있나 봐줘" -> ACTION muse
"부산 지도 좀" -> ACTION map 부산
"배고픈데 이 근처 밥 먹을 데 없나" -> ACTION near 맛집
"토론토 전철 오늘 말썽 없나" -> ACTION transit 토론토
"프랑스 수도가 어디야" -> CHAT
"엑셀 열어 줘" -> CHAT
"그 뉴스가 무슨 뜻이야" -> CHAT`;
function actionOf(reply) {
  const m = reply.match(/\bACTION:?[ \t]+([a-z]+)[ \t]*(.*)/); if (!m) return null;
  const what = m[1].toLowerCase(); let text = m[2].replace(/[<>"`*]/g, '').replace(/^(nothing|none)$/i, '').trim().slice(0, 100);
  if (what === 'weather' || what === 'tomorrow') text = text.replace(/오늘|내일|지금|현재|여기|\b(today|tomorrow|now|here)\b/gi, '').trim(); // the place search knows a town called Todaya
  if (what === 'view') { const v = text.toLowerCase().replace(/^main$/, ''); return Object.hasOwn(VIEWS, v) ? { type: 'view', view: v } : null; }
  if (what === 'timer') { const seconds = Math.round(parseFloat(text) * 60); return seconds > 0 && seconds <= 86400 ? { type: 'timer', seconds, label: '' } : null; }
  if (what === 'open') return Object.hasOwn(SITES, text.toLowerCase()) ? { type: 'open', url: SITES[text.toLowerCase()] } : null;
  if (what === 'youtube' || what === 'google') return text ? { type: 'open', url: SEARCH[what] + encodeURIComponent(text) } : { type: 'open', url: SITES[what] };
  if (what === 'near') { const [kind, ...where] = text.split(/\s+/); return Object.hasOwn(SPOTS, kind) ? { type: 'spots', kind, place: where.join(' '), text } : null; }
  if (what === 'todo') return text ? { type: 'todo', text } : null;
  if (what === 'sat') return text ? { type: 'sat', name: text, on: true } : null;
  return { news: { type: 'news', topic: topicOf(text) }, map: { type: 'map', open: true, place: text }, closemap: { type: 'map', open: false }, weather: { type: 'weather', place: text }, tomorrow: { type: 'weather', place: text, tomorrow: true },
    transit: { type: 'transit', place: text }, briefing: { type: 'briefing' }, cancel: { type: 'cancel' }, todos: { type: 'todos' }, muse: { type: 'muse' } }[what] || null;
}
// Each city's own open data, no key: where it is, where to read it, and how to turn it into { alerts, more }.
const TRANSIT = [
  { city: 'Toronto', at: [43.65, -79.38], url: 'http://localhost:8001/transit', read(d) {
    const now = d.routes.filter(r => !r.activePeriodGroup || r.activePeriodGroup.includes('Current')), slow = now.filter(r => r.effectDesc === 'Reduced Speed Zone'), lifts = (d.accessibility || []).length;
    const more = [...new Set(slow.map(r => r.route))].map(line => { const n = slow.filter(r => r.route === line).length; return `Subway line ${line} is slower than usual on ${n} ${n > 1 ? 'stretches' : 'stretch'} because of track work.`; });
    if (lifts) more.push(`${lifts} ${lifts > 1 ? 'elevators or escalators are' : 'elevator or escalator is'} out of service.`);
    return { alerts: now.filter(r => !slow.includes(r)).map(r => r.headerText || r.title || ''), more };
  } },
  { city: 'London', at: [51.51, -0.13], url: 'https://api.tfl.gov.uk/Line/Mode/tube,elizabeth-line,dlr,overground/Status', read(d) {
    const bad = d.filter(l => !l.lineStatuses.some(s => s.statusSeverity === 10));
    return { alerts: bad.map(l => l.name + ' line: ' + l.lineStatuses[0].statusSeverityDescription.toLowerCase()).map(t => t.replace('line line', 'line')), more: bad.length ? ['The other lines have a good service.'] : [], most: 8 };
  } },
  { city: 'New York', at: [40.71, -74.0], url: 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/camsys%2Fsubway-alerts.json', read(d, now) {
    const on = d.entity.map(e => e.alert).filter(a => (a.active_period || []).some(p => (p.start || 0) <= now / 1000 && (!p.end || p.end > now / 1000))), type = a => a['transit_realtime.mercury_alert']?.alert_type || '';
    const planned = on.filter(a => /^Planned/.test(type(a))).length;
    return { alerts: on.filter(a => !/^Planned|Station Notice/.test(type(a))).map(a => a.header_text.translation[0].text.replace(/[[\]]/g, '').replace(/\s+/g, ' ')), more: planned ? [`There ${planned > 1 ? 'are ' + planned + ' planned subway changes' : 'is 1 planned subway change'} as well.`] : [] };
  } },
  { city: 'Tokyo', at: [35.68, 139.7], url: 'https://api-public.odpt.org/api/v4/odpt:TrainInformation', read(d) {
    const late = d.filter(l => !/遅延はありません|平常/.test(l['odpt:trainInformationText']?.ja || ''));
    return { alerts: late.map(l => l['owl:sameAs'].split('.').pop() + ' line: delays or changes'), more: ['This covers the Toei subway only, not Tokyo Metro or JR.'] };
  } },
];
const transitAt = spot => TRANSIT.find(c => Math.hypot(spot.latitude - c.at[0], spot.longitude - c.at[1]) < 0.4);
function transitSummary(city, { alerts, more, most = 3 }) {
  const said = alerts.length ? [`${city} transit has ${alerts.length} service ${alerts.length > 1 ? 'alerts' : 'alert'} right now.`, ...alerts.slice(0, most).map(t => t.trim().replace(/[.\s]*$/, '.'))] : [`${city} transit reports no unplanned problems right now.`];
  if (alerts.length > most) said.push(`And ${alerts.length - most} more.`);
  return [...said, ...more].join(' ');
}
// LOGIC-END

const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
const HELPER = 'http://localhost:8001';
let view = '';
const onOpen = {};
function showView(name) {
  if (name && mapOpen) closeMap();
  view = name;
  document.body.classList.toggle('away', !!name);
  $('views').hidden = !name;
  for (const s of document.querySelectorAll('[data-screen]')) s.hidden = s.dataset.screen !== name;
  for (const b of document.querySelectorAll('#viewnav [data-view]')) b.setAttribute('aria-pressed', b.dataset.view === name);
  // the to-do and timer panels move into the daily screen instead of existing twice
  if (name === 'daily') $('dailyleft').append(document.querySelector('.tasks')), $('dailyright').prepend(document.querySelector('.timerbox'));
  else $('side').prepend(document.querySelector('.tasks')), $('side').append(document.querySelector('.timerbox'));
  onOpen[name]?.();
}
for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => showView(b.dataset.view);
addEventListener('keydown', e => { if (e.key === 'Escape' && view && !document.querySelector('dialog[open]')) showView(''); });

// ---- Muse, through files in D:\Dorothy that Google Drive carries
const helperPost = async (path, value) => { const res = await fetch(HELPER + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(value) }); if (!res.ok) throw new Error(path + ' ' + res.status); };
async function askMuse(request) {
  if (SECRET.test(request)) return 'I did not send that, because it mentions a password or an account number.';
  const now = new Date(), local = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  await helperPost('/inbox', { id: 'dorothy-' + local.replace(/[-:]/g, '').replace('T', '-') + '-' + Math.random().toString(36).slice(2, 6), time: local + '+09:00', request });
  return 'I sent that to Muse. I will read you the answer when it comes.';
}
// Korean is read by the voice inside Windows: Dorothy's own voice only knows English, and nothing leaves the computer
async function speakKorean(text) {
  const find = () => speechSynthesis.getVoices().find(v => v.lang.startsWith('ko') && v.localService);
  for (let i = 0; i < 10 && !find(); i++) await new Promise(r => setTimeout(r, 200));
  if (!find()) throw new Error('한국어 목소리가 없어요');
  $('status').textContent = '말하는 중 · 멈추려면 IDLE'; document.body.dataset.mode = 'speak';
  for (const part of text.split(/(?<=[.!?。])\s+|\n+/).filter(p => /[\p{L}\p{N}]/u.test(p))) {
    const stopped = await new Promise(done => {
      const u = Object.assign(new SpeechSynthesisUtterance(part), { voice: find(), lang: 'ko-KR', onend: () => done(false), onerror: () => done(true), onboundary: () => { kick = 0.6; } });
      speechSynthesis.speak(u);
    });
    if (stopped) return;
  }
}
$('rest').addEventListener('click', () => { speechSynthesis.cancel(); hush = true; playing?.stop(); });
let looking = false;
async function checkMuse() {
  const free = () => mode === 'wake' || mode === 'command' && Date.now() - lastWords > 3000;
  if (looking || !free()) return;
  looking = true;
  try {
    const got = findAnswer(await api(HELPER + '/outbox'));
    if (!got || !free()) return;
    setMode('busy');
    $('heard').textContent = '뮤즈의 답: ' + got.request; $('text').textContent = got.answer;
    // marked first, so a failing voice cannot make her repeat it for ever; the text stays on screen
    await helperPost('/read', { id: got.id, time: got.time, request: got.request });
    await speak(KOREAN.test(got.answer) ? '뮤즈에게 답이 왔어요.\n' + got.answer : got.answer);
  } catch (err) { if (mode === 'busy') $('text').textContent += '\n(' + err.message + ')'; else console.warn('muse', err); }
  finally { looking = false; if (mode === 'busy') setMode('command'); }
}
setInterval(checkMuse, 5000);

// A page whose server is gone looks alive but can do nothing, so it says so, and starts afresh when the server is back
let refused = 0;
setInterval(async () => {
  try { await fetch('/health', { signal: AbortSignal.timeout(4000) }); if (refused > 1) location.reload(); refused = 0; }
  catch (err) { if (err.name === 'TypeError' && ++refused > 1) $('offline').hidden = false; } // a slow answer is not a dead server
}, 3000);

// ---- news, through start-voice.ps1 because Google News does not allow pages to read it directly
const CLOSED_NEWS = /joinsmediacanada\.com/; // this paper refuses readers in Korea, so its links open an empty page
async function headlines(query) {
  const res = await fetch(HELPER + '/news?q=' + encodeURIComponent(query), { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(res.status);
  return [...new DOMParser().parseFromString(await res.text(), 'text/xml').querySelectorAll('item')].filter(i => !CLOSED_NEWS.test(i.querySelector('source')?.getAttribute('url'))).map(i => { const from = i.querySelector('source')?.textContent || ''; return { title: (i.querySelector('title')?.textContent || '').replace(' - ' + from, ''), url: i.querySelector('link')?.textContent || '', from, at: new Date(i.querySelector('pubDate')?.textContent) }; }).filter(i => i.url.startsWith('https://'));
}
// read aloud in Korean, because the headlines are Korean
async function readNews(topic) {
  const items = await headlines(topic).catch(() => null);
  if (!items) return '뉴스를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
  if (!items.length) return (topic ? topic + ' ' : '') + '뉴스를 찾지 못했어요.';
  return (topic ? topic + ' 뉴스예요.' : '오늘 주요 뉴스예요.') + '\n' + items.slice(0, 3).map((i, n) => `${n + 1}. ${i.title}`).join('\n');
}
// shortcut: live service status only for the cities in TRANSIT, others get news; Seoul and Sydney need a free key
async function transit(place) {
  const spot = place ? await findSpot(place) : here;
  if (!spot) return 'I could not find that area.';
  const source = transitAt(spot);
  if (!source) return spot.name + ' 전체 운행 알림은 연결되지 않아서 뉴스를 찾았어요. 정류장 출발 시간은 정류장 보여 달라고 하면 지도에 나와요.\n' + await readNews(spot.name + ' 대중교통');
  try { return transitSummary(source.city, source.read(await api(source.url), Date.now())); } catch (err) { console.warn(err); return `I could not reach the ${source.city} transit service just now.`; }
}
async function news(list, query, most = 8) {
  list.replaceChildren(make('li', { className: 'soft', textContent: '뉴스를 불러오는 중' }));
  const asked = list.asked = {};
  let rows;
  try {
    const items = await headlines(query);
    rows = items.sort((a, b) => b.at - a.at).slice(0, most).map(i => make('li', {}, make('a', { href: i.url, target: '_blank', rel: 'noopener', className: 'row' },
      make('small', {}, make('span', { className: 'sky', textContent: i.from }), make('span', { textContent: ago(i.at) })), i.title)));
    if (!rows.length) rows = [make('li', { className: 'soft', textContent: '찾은 뉴스가 없어요' })];
  } catch (err) { rows = [make('li', { className: 'soft', textContent: '뉴스를 불러오지 못했어요 (' + err.message + ')' })]; }
  if (list.asked === asked) list.replaceChildren(...rows);
}
const ago = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; };
const now24 = (offset = 32400) => new Date(Date.now() + offset * 1000).toISOString().slice(11, 19);

// ---- local
let area = here, topic = '';
const PLACES = { museum: '박물관', attraction: '명소', viewpoint: '전망대', hospital: '병원', pharmacy: '약국', townhall: '관공서', cafe: '카페', restaurant: '음식점', fuel: '주유소' };
const airWord = (v, steps) => ['좋음', '보통', '나쁨', '매우 나쁨'][steps.findIndex(s => v <= s)] || '매우 나쁨';
function showLocalTime() { if (area.timezone) { const t = localTime(area.timezone); $('localtime').textContent = t.time + (t.gap === '한국 시간' ? '' : ' · ' + t.gap); } }
setInterval(() => { if (view === 'local') showLocalTime(); }, 1000);
async function openArea(place) {
  area = place;
  const { latitude: y, longitude: x } = place, still = () => area === place;
  for (const b of document.querySelectorAll('[data-area]')) b.setAttribute('aria-pressed', b.dataset.area === place.name);
  $('localname').textContent = place.name; showLocalTime(); $('localmap').src = 'https://www.openstreetmap.org/export/embed.html?layer=mapnik&bbox=' + encodeURIComponent([x - 0.06, y - 0.045, x + 0.06, y + 0.045]) + '&marker=' + encodeURIComponent(y + ',' + x);
  $('localbus').href = mapSearch(abroad(place) ? 'bus stop' : place.name + ' 버스정류장', place); $('localroad').href = mapSearch(abroad(place) ? 'station' : place.name + ' 터미널', place);
  for (const id of ['ltemp', 'lpm10', 'lpm25']) $(id).textContent = '–';
  $('lsky').textContent = '불러오는 중'; $('lalerts').replaceChildren(); $('lplaces').replaceChildren(make('li', { className: 'soft', textContent: '불러오는 중' }));
  news($('lnews'), (place.name + ' ' + topic).trim(), 12);
  const spot = `latitude=${y}&longitude=${x}&timezone=auto`;
  Promise.all([api(`https://api.open-meteo.com/v1/forecast?${spot}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&forecast_days=2&wind_speed_unit=ms`), api(`https://air-quality-api.open-meteo.com/v1/air-quality?${spot}&current=pm10,pm2_5`)]).then(([w, air]) => {
    if (!still()) return;
    const r = Math.round, c = w.current, d = w.daily, pm10 = air.current.pm10, pm25 = air.current.pm2_5;
    $('ltemp').textContent = r(c.temperature_2m) + '°'; $('lpm10').textContent = r(pm10); $('lpm25').textContent = r(pm25);
    $('lpm10word').textContent = 'PM10 ' + airWord(pm10, [30, 80, 150]); $('lpm25word').textContent = 'PM2.5 ' + airWord(pm25, [15, 35, 75]);
    $('lsky').textContent = `${skyKo(c.weather_code)} · 바람 ${c.wind_speed_10m}m/s · 습도 ${c.relative_humidity_2m}%`;
    const alerts = [];
    ['오늘', '내일'].forEach((day, i) => {
      if (d.precipitation_probability_max[i] >= 50) alerts.push(['비 소식', `${day} 비 올 확률 ${d.precipitation_probability_max[i]}%`]);
      if (d.temperature_2m_min[i] <= 0) alerts.push(['영하', `${day} 최저 ${r(d.temperature_2m_min[i])}°, 수도 동파 조심`]);
      if (d.wind_speed_10m_max[i] >= 10) alerts.push(['강한 바람', `${day} 최대 ${r(d.wind_speed_10m_max[i])}m/s`]);
    });
    if (pm10 > 80 || pm25 > 35) alerts.push(['미세먼지', '밖에서는 마스크를 쓰세요']);
    $('lalerts').replaceChildren(...(alerts.length ? alerts : [['이상 없음', '오늘과 내일 조심할 날씨가 없어요']]).map(([k, t]) => make('li', { className: 'row' }, make('small', {}, make('span', { className: 'green', textContent: k })), t)));
  }).catch(err => { if (still()) $('lsky').textContent = '날씨를 불러오지 못했어요 (' + err.message + ')'; });
  api('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:20];nwr(around:5000,${y},${x})[name][~"^(tourism|amenity)$"~"^(${Object.keys(PLACES).join('|')})$"];out center 200;` }) }).then(found => {
    if (!still()) return;
    const km = p => Math.hypot((p.lat - y) * 111.2, (p.lon - x) * 111.2 * Math.cos(y * Math.PI / 180)), seen = new Set();
    const near = found.elements.map(e => ({ name: e.tags.name, kind: PLACES[e.tags.tourism] || PLACES[e.tags.amenity], ...(e.center || { lat: e.lat, lon: e.lon }) })).map(p => ({ ...p, km: km(p) })).sort((a, b) => a.km - b.km).filter(p => !seen.has(p.name) && seen.add(p.name)).slice(0, 12);
    $('lplaces').replaceChildren(...(near.length ? near.map(p => make('li', {}, make('a', { className: 'row split', target: '_blank', rel: 'noopener', href: 'https://map.naver.com/p/search/' + encodeURIComponent(place.name + ' ' + p.name) }, make('span', { textContent: p.name }), make('small', { textContent: p.km.toFixed(1) + 'km · ' + p.kind })))) : [make('li', { className: 'soft', textContent: '5km 안에 등록된 곳이 없어요' })]));
  }).catch(err => { if (still()) $('lplaces').replaceChildren(make('li', { className: 'soft', textContent: '주변 장소를 불러오지 못했어요 (' + err.message + ')' })); });
}
onOpen.local = () => openArea(area);
for (const b of document.querySelectorAll('[data-topic]')) b.onclick = () => { topic = b.dataset.topic; for (const o of document.querySelectorAll('[data-topic]')) o.setAttribute('aria-pressed', o === b); news($('lnews'), (area.name + ' ' + topic).trim(), 12); };
async function areaNamed(name) { const s = await findSpot(name); return s && { name, english: s.english, country: s.country, timezone: s.timezone, latitude: s.latitude, longitude: s.longitude }; }
const showAreas = () => $('areachips').replaceChildren(...cities.map(c => { const b = make('button', { className: 'chip', onclick: () => openArea(c) }, c.name); b.dataset.area = c.name; b.setAttribute('aria-pressed', c.name === area.name); return b; }));
citiesChanged = () => { showAreas(); showGlobeLists(); };
showAreas();
$('areaform').onsubmit = async e => {
  e.preventDefault();
  const name = $('areaname').value.trim(); if (!name) return;
  const a = await areaNamed(name).catch(() => null);
  if (a) { $('areaname').value = ''; openArea(a); } else $('lsky').textContent = '"' + name + '"을(를) 찾지 못했어요';
};

// ---- system
const loads = [];
let statsTimer;
const gb = n => (n / 2 ** 30).toFixed(1);
function drawLoads() {
  const c = $('loadchart'), w = c.width = c.clientWidth * devicePixelRatio, h = c.height = c.clientHeight * devicePixelRatio, g = c.getContext('2d');
  g.strokeStyle = '#edf2f714'; for (const y of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
  for (const [key, color] of [['cpu', '#38bdf8'], ['gpu', '#a855f7']]) {
    g.beginPath(); g.strokeStyle = color; g.lineWidth = 1.6 * devicePixelRatio;
    loads.forEach((l, i) => g.lineTo(w * (i + 30 - loads.length) / 29, h - 3 - (l[key] ?? 0) / 100 * (h - 6))); g.stroke();
  }
}
const bar = (id, used, total, text) => { $(id).textContent = total ? text : '–'; $(id + 'bar').style.width = total ? used / total * 100 + '%' : 0; };
async function readStats() {
  clearTimeout(statsTimer);
  if (view !== 'system') return;
  try {
    const s = await api(HELPER + '/stats');
    if (s.cpu === undefined) $('sysnote').textContent = '측정 중';
    else {
      loads.push({ cpu: s.cpu, gpu: s.gpu?.load }); if (loads.length > 30) loads.shift();
      $('scpu').textContent = s.cpu + '%'; $('sgpu').textContent = s.gpu ? s.gpu.load + '%' : '–'; $('sgputemp').textContent = s.gpu ? s.gpu.temp + '°C' : '–'; $('swatt').textContent = s.gpu ? Math.round(s.gpu.watt) + 'W' : '–';
      bar('sram', s.ram.used, s.ram.total, `${gb(s.ram.used)} / ${gb(s.ram.total)} GB`);
      bar('svram', s.gpu?.used, s.gpu?.total, s.gpu && `${(s.gpu.used / 1024).toFixed(1)} / ${(s.gpu.total / 1024).toFixed(1)} GB`);
      s.disks.forEach((d, i) => i < 2 && ($('sdisk' + i + 'name').textContent = d.name + ' 드라이브', bar('sdisk' + i, d.used, d.total, `${gb(d.used)} / ${gb(d.total)} GB`)));
      $('sdown').textContent = (s.net.down * 8 / 1e6).toFixed(1); $('sup').textContent = (s.net.up * 8 / 1e6).toFixed(1);
      $('sysnote').textContent = '켜진 지 ' + Math.floor(s.up / 3600) + '시간 ' + Math.floor(s.up / 60) % 60 + '분';
      $('sprocs').replaceChildren(...s.top.map(p => make('li', { className: 'row split' }, make('span', { textContent: p.name }), make('small', {}, make('span', { className: 'sky', textContent: p.cpu.toFixed(1) + '%' }), make('span', { textContent: gb(p.ram) + ' GB' })))));
      drawLoads();
    }
  } catch (err) { $('sysnote').textContent = '읽지 못했어요 (' + err.message + ')'; }
  $('sllm').textContent = took.llm ? (took.llm / 1000).toFixed(1) : '–'; $('stts').textContent = took.tts ? (took.tts / 1000).toFixed(1) : '–'; $('smode').textContent = $('status').textContent;
  statsTimer = setTimeout(readStats, 2000);
}
onOpen.system = () => { readStats(); $('slog').replaceChildren(...notes.slice(-25).reverse().map(splitNote).map(n => make('li', { className: 'row' }, make('small', {}, make('span', { className: n.who === '나' ? 'sky' : 'green', textContent: n.who === '나' ? '음성·채팅' : n.who }), make('span', { textContent: n.day.slice(5) + ' ' + n.time })), n.text))); };

// ---- routines: they run while this page is open
let routines = load('routines', [{ name: '모닝 브리핑', time: '07:30', does: 'briefing', value: '', on: false }]), events = load('events', []);
const DOES = { briefing: '브리핑 읽기', weather: '날씨 읽기', todos: '할 일 알려주기', say: '화면에 알림', open: '사이트 열기' };
let editing = null;
function showRoutines() {
  save('routines', routines);
  for (const list of document.querySelectorAll('.routines')) list.replaceChildren(...(routines.length ? routines : [null]).map(r => {
    if (!r) return make('li', { className: 'soft', textContent: '아직 루틴이 없어요' });
    const on = make('button', { className: 'switch', onclick: () => { r.on = !r.on; r.last = ''; if (r.on && minutesOf(r.time) <= new Date().getHours() * 60 + new Date().getMinutes()) r.last = dayOf(new Date()); showRoutines(); } });
    on.setAttribute('role', 'switch'); on.setAttribute('aria-checked', r.on); on.setAttribute('aria-label', r.name + ' 켜기');
    return make('li', {}, make('button', { className: 'name', title: '고치기', onclick: () => editRoutine(r) }, r.name, make('small', { textContent: r.time + ' · ' + DOES[r.does] })), make('button', { className: 'chip', textContent: '실행', ariaLabel: r.name + ' 지금 실행', onclick: () => runRoutine(r) }), on);
  }));
  $('routinecount').textContent = routines.filter(r => r.on).length + '개 켜짐';
  showTimeline();
}
function editRoutine(r) {
  editing = r; $('rname').value = r?.name || ''; $('rtime').value = r?.time || '08:00'; $('rdoes').value = r?.does || 'briefing'; $('rvalue').value = r?.value || ''; $('rdelete').hidden = !r; $('rdoes').onchange(); $('builder').showModal();
}
$('rdoes').append(...Object.entries(DOES).map(([value, textContent]) => make('option', { value, textContent })));
$('rdoes').onchange = () => { const d = $('rdoes').value; $('rvaluebox').hidden = d !== 'say' && d !== 'open'; $('rvalue').required = !$('rvaluebox').hidden; $('rvalue').placeholder = d === 'open' ? 'https://...' : '알려줄 내용'; };
$('builderform').onsubmit = e => {
  const value = $('rvalue').value.trim(), does = $('rdoes').value;
  if (does === 'open' && !/^https?:\/\/\S+$/i.test(value)) { e.preventDefault(); $('rvalue').setCustomValidity('https:// 로 시작하는 주소를 적어 주세요'); $('rvalue').reportValidity(); return; }
  const time = $('rtime').value, passed = minutesOf(time) <= new Date().getHours() * 60 + new Date().getMinutes();
  const made = { name: $('rname').value.trim(), time, does, value, on: true, last: passed ? dayOf(new Date()) : '' };
  if (editing) Object.assign(editing, made, { on: editing.on }); else routines.push(made);
  showRoutines();
};
$('rvalue').oninput = () => $('rvalue').setCustomValidity('');
$('rcancel').onclick = () => $('builder').close();
$('rdelete').onclick = () => { routines = routines.filter(r => r !== editing); $('builder').close(); showRoutines(); };
for (const b of document.querySelectorAll('.newroutine')) b.onclick = () => editRoutine(null);

const pending = () => todos.filter(t => !t.done), todaysEvents = () => events.filter(e => e.day === dayOf(new Date())).sort((a, b) => a.time.localeCompare(b.time));
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
async function briefing() {
  const sky = await weather('', false).catch(() => 'I could not get the weather.'), ahead = todaysEvents().filter(e => !e.done).length, n = pending().length;
  return `Here is your briefing. ${sky} You have ${n ? plural(n, 'task') : 'no tasks'} left and ${ahead ? plural(ahead, 'event') : 'no events'} ahead today.`;
}
// what is on the screen now, so answers fit the user's real lists
const onScreen = () => '\n\nTasks left: ' + (pending().slice(0, 20).map(t => t.text).join('; ') || 'none') + '. Events today: ' + (todaysEvents().map(e => e.time + ' ' + e.title).join('; ') || 'none') + '. Timers running: ' + timers.length + '.\nYou see only these lists. Never invent tasks, events, news, mail or readings, and never say you did, added, opened or started something: in this answer you can only talk.';
async function runRoutine(r) {
  if (mode === 'busy') return;
  if (r.does === 'say') return alarm(r.value);
  if (r.does === 'open') { const tab = window.open(r.value); if (tab) tab.opener = null; $('text').textContent = tab ? r.name + ': 사이트를 열었어요' : '크롬이 새 창을 막았어요. 주소창 오른쪽에서 팝업을 허용해 주세요.'; return; }
  const was = mode;
  if (was !== 'off') setMode('busy');
  try {
    const line = r.does === 'weather' ? await weather('', false) : r.does === 'todos' ? `You have ${pending().length ? plural(pending().length, 'task') : 'no tasks'} left.` : await briefing();
    $('heard').textContent = r.name; $('text').textContent = line;
    if (was !== 'off') await speak(line);
  } catch (err) { $('text').textContent = r.name + ' 오류: ' + err.message; }
  if (was !== 'off') setMode('wake');
}
setInterval(() => {
  if (mode === 'busy') return;
  const now = new Date(), r = routines.find(r => r.on && isDue(r.time, r.last, now));
  if (r) { r.last = dayOf(now); showRoutines(); return void runRoutine(r); }
  const e = events.find(e => !e.done && e.day === dayOf(now) && minutesOf(e.time) <= now.getHours() * 60 + now.getMinutes());
  if (e) { e.done = true; saveEvents(); alarm(e.time + ' ' + e.title); }
}, 1000);

// ---- daily
function saveEvents() { events = events.filter(e => e.day >= dayOf(new Date())); save('events', events); showTimeline(); }
function showTimeline() {
  const now = new Date(), today = todaysEvents().map(e => ({ time: e.time, title: e.title, word: e.done ? '지남' : '예정', done: e.done, e }));
  const rows = [...today, ...routines.filter(r => r.on).map(r => ({ time: r.time, title: r.name, word: '루틴', done: r.last === dayOf(now) }))].sort((a, b) => a.time.localeCompare(b.time));
  $('timeline').replaceChildren(...(rows.length ? rows.map(o => make('li', { className: 'row split' + (o.done ? ' done' : '') }, make('small', { className: 'sky', textContent: o.time }), make('span', { textContent: o.title }), make('small', { textContent: o.word }), ...(o.e ? [make('button', { textContent: '✕', ariaLabel: o.title + ' 삭제', onclick: () => { events = events.filter(e => e !== o.e); saveEvents(); } })] : []))) : [make('li', { className: 'soft', textContent: '오늘 일정이 없어요. 아래에서 추가하세요.' })]));
}
$('eventform').onsubmit = e => {
  e.preventDefault();
  const title = $('eventtitle').value.trim(), time = $('eventtime').value, now = new Date(); if (!title || !time) return;
  events.push({ day: dayOf(now), time, title, done: minutesOf(time) <= now.getHours() * 60 + now.getMinutes() });
  $('eventtitle').value = ''; saveEvents();
};
onOpen.daily = () => {
  const ahead = todaysEvents().filter(e => !e.done);
  $('brieftext').textContent = `${here.name} 날씨는 지금 ${$('temp').textContent}, 최고 ${$('high').textContent} 최저 ${$('low').textContent}, 비 올 확률 ${$('rain').textContent}예요. 할 일 ${pending().length}개, 남은 일정 ${ahead.length}개가 있어요.` + (ahead[0] ? ` 다음 일정은 ${ahead[0].time} ${ahead[0].title}.` : '');
  $('scratch').value = $('memo').value; showTimeline();
};
$('playbrief').onclick = () => runRoutine({ name: '브리핑', does: 'briefing' });
$('scratch').oninput = () => { $('memo').value = $('scratch').value; $('memo').oninput(); };
async function keep(who, box, said) {
  const text = box.value.trim(); if (!text) return false;
  if (SECRET.test(text)) { said.textContent = '비밀번호나 계좌번호 같은 내용은 저장하지 않아요'; return false; }
  try { await note(who, text); } catch (err) { said.textContent = '저장하지 못했어요 (' + err.message + ')'; return false; }
  said.textContent = '기록에 저장했어요'; return true;
}
$('scratchsave').onclick = async () => { if (await keep('메모', $('scratch'), $('scratchsaid'))) { $('scratch').value = ''; $('scratch').oninput(); } };

// ---- brain: the notes in D:\Dorothy
let brain = [], links = [], chosen = null, by = 0.4, bx = 0.2, brainQuery = '';
function openBrain() {
  const all = notes.map(splitNote), hit = brainQuery ? new Set(recall(brainQuery, notes, 60)) : null;
  // shortcut: draws the newest 150 notes, add paging if older ones must be on the sphere too
  brain = (hit ? all.filter(n => hit.has(n.line) || n.line.includes(brainQuery)) : all).slice(-150);
  links = noteLinks(brain);
  brain.forEach((n, i) => { const y = 1 - 2 * (i + 0.5) / brain.length, r = Math.sqrt(1 - y * y), a = i * 2.39996; n.at = [r * Math.cos(a), y, r * Math.sin(a)]; });
  if (!brain.includes(chosen)) chosen = brain.find(n => n.line === chosen?.line) || brain.at(-1) || null;
  $('braincount').textContent = notes.length + '개 기록 · 연결 ' + links.length + '개';
  const days = Map.groupBy([...brain].reverse(), n => n.day);
  $('tree').replaceChildren(...(days.size ? [...days].map(([day, list], i) => make('details', { open: i < 3 || !!brainQuery }, make('summary', {}, day, make('small', { textContent: list.length })), ...list.map(n => make('button', { className: 'leaf', textContent: n.text, onclick: () => choose(n) })))) : [make('p', { className: 'soft', textContent: brainQuery ? '찾는 기록이 없어요' : '아직 기록이 없어요' })]));
  choose(chosen);
}
const colorOf = n => n.who === '나' ? '#38bdf8' : n.who === '기억' ? '#34d399' : '#a855f7';
function choose(n) {
  chosen = n; $('notebox').replaceChildren(); if (!n) return;
  const near = links.flatMap(([a, b]) => brain[a] === n ? [brain[b]] : brain[b] === n ? [brain[a]] : []);
  const part = (cls, title, text) => text ? [make('b', { className: 'tagline ' + cls, textContent: title }), make('p', { textContent: text })] : [];
  $('notebox').append(make('small', { className: 'soft', textContent: `${n.day} ${n.time} · ${n.who === '나' ? '대화' : n.who}` }), ...part('sky', n.who === '나' ? '내가 한 말' : n.who, n.text), ...part('green', '도로시', n.reply));
  $('near').replaceChildren(...(near.length ? near.map(o => make('li', {}, make('button', { className: 'row', textContent: o.text, onclick: () => choose(o) }))) : [make('li', { className: 'soft', textContent: '비슷한 기록이 없어요' })]));
}
onOpen.brain = openBrain;
$('brainfind').oninput = () => { brainQuery = $('brainfind').value.trim(); openBrain(); };
$('newnote').onclick = () => { $('notesaid').textContent = ''; $('notedialog').showModal(); };
$('notecancel').onclick = () => $('notedialog').close();
$('noteform').onsubmit = async e => { e.preventDefault(); if (await keep($('noteremember').checked ? '기억' : '메모', $('notetext'), $('notesaid'))) { $('notetext').value = ''; $('notedialog').close(); chosen = null; brainQuery = $('brainfind').value = ''; openBrain(); } };
const turned = ([x, y, z], yaw, tilt) => { const a = x * Math.cos(yaw) - z * Math.sin(yaw), d = x * Math.sin(yaw) + z * Math.cos(yaw); return [a, y * Math.cos(tilt) + d * Math.sin(tilt), d * Math.cos(tilt) - y * Math.sin(tilt)]; };
function sharp(canvas) { const k = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); } const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
function drawBrain() {
  const [g, w, h] = sharp($('brainball')), R = Math.min(w, h) * 0.4, at = brain.map(n => { const p = turned(n.at, by, bx), k = 1 / (1 - p[2] * 0.25); return n.on = [w / 2 + p[0] * R * k, h / 2 + p[1] * R * k, p[2]]; }), here = brain.indexOf(chosen);
  g.strokeStyle = '#38bdf81f'; g.beginPath(); g.arc(w / 2, h / 2, R * 1.04, 0, 7); g.stroke();
  for (const [a, b] of links) { const mine = a === here || b === here; g.strokeStyle = mine ? '#38bdf8' : '#8b9bb438'; g.lineWidth = mine ? 1.6 : 0.8; g.beginPath(); g.moveTo(at[a][0], at[a][1]); g.lineTo(at[b][0], at[b][1]); g.stroke(); }
  g.font = '12px "Noto Sans KR",sans-serif'; g.textAlign = 'center';
  brain.forEach((n, i) => {
    const [x, y, z] = at[i], mine = i === here;
    g.globalAlpha = mine ? 1 : 0.35 + 0.6 * (z + 1) / 2; g.fillStyle = colorOf(n); g.beginPath(); g.arc(x, y, mine ? 8 : 3 + 2 * (z + 1) / 2, 0, 7); g.fill();
    if (mine || z > 0.55 && brain.length <= 40) { g.fillStyle = '#edf2f7'; g.fillText(n.text.length > 16 ? n.text.slice(0, 16) + '…' : n.text, x, y + 20); }
  });
  g.globalAlpha = 1;
}
let pulled = false;
function draggable(canvas, move, click) {
  let from = null, far = 0;
  canvas.onpointerdown = e => { from = [e.clientX, e.clientY]; far = 0; pulled = true; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; far += Math.abs(dx) + Math.abs(dy); from = [e.clientX, e.clientY]; move(dx, dy); };
  canvas.onpointerup = canvas.onpointercancel = e => { if (from && far < 5 && e.type === 'pointerup') { const box = canvas.getBoundingClientRect(); click(e.clientX - box.left, e.clientY - box.top); } from = null; pulled = false; };
}
draggable($('brainball'), (dx, dy) => { by -= dx * 0.006; bx = Math.max(-1.4, Math.min(1.4, bx + dy * 0.006)); }, (x, y) => {
  const near = brain.map(n => [Math.hypot(n.on[0] - x, n.on[1] - y) - n.on[2] * 4, n]).sort((a, b) => a[0] - b[0])[0];
  if (near && near[0] < 18) choose(near[1]);
});

// ---- globe
const rad = Math.PI / 180, CITIES = () => cities;
let city = null, sat = null, yaw = 127 * rad, tilt = 0.5, toYaw = yaw, toTilt = tilt, zoom = 1, offset = 32400;
const setGlobe = { grid: true, orbits: true, spin: false };
async function openCity(c) {
  city = c; sat = null; toYaw = c.longitude * rad; toTilt = Math.max(-1.2, Math.min(1.2, c.latitude * rad)); showGlobeLists();
  $('gname').textContent = c.name; $('gcoords').textContent = `${Math.abs(c.latitude).toFixed(2)}°${c.latitude < 0 ? 'S' : 'N'} ${Math.abs(c.longitude).toFixed(2)}°${c.longitude < 0 ? 'W' : 'E'}`;
  $('gtemp').textContent = '–'; $('gsky').textContent = '불러오는 중'; const land = c.country && c.country !== '대한민국' ? c.country : c.name; $('gnewsof').textContent = land; news($('gnews'), land, 4); if (c.zoom) zoom = c.zoom;
  try {
    const w = await api(`https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto&wind_speed_unit=ms`);
    if (city !== c) return;
    offset = w.utc_offset_seconds; $('gzone').textContent = 'UTC' + (offset < 0 ? '-' : '+') + Math.abs(offset) / 3600;
    $('gtemp').textContent = Math.round(w.current.temperature_2m) + '°C'; $('gsky').textContent = `${skyKo(w.current.weather_code)} · 습도 ${w.current.relative_humidity_2m}% · ${w.current.wind_speed_10m}m/s`;
  } catch (err) { if (city === c) $('gsky').textContent = '날씨를 불러오지 못했어요'; }
}
function showGlobeLists() {
  $('gcities').replaceChildren(...CITIES().map(c => { const b = make('button', { className: 'chip', onclick: () => openCity(c) }, c.name); b.setAttribute('aria-pressed', c.name === city?.name); return make('li', {}, b); }));
}
let sats = [], shown = [], satError = '';
const picked = load('sats', { groups: ['station', 'korea', 'starlink'], ids: [25544, 48274, 20580, 43823] });
const nameOf = s => SATNAMES[s.id] || s.name;
function pickSats() {
  save('sats', picked);
  shown = sats.filter(s => picked.groups.includes(s.group.id) || picked.ids.includes(s.id));
  // the ones ticked by name come last, so they are drawn on top
  shown.sort((a, b) => picked.ids.includes(a.id) - picked.ids.includes(b.id));
  for (const s of shown) if (!s.at) placeSat(s);
  if (sat && !shown.includes(sat)) sat = null;
  showSats();
}
const ticked = (list, value, on) => on ? [...new Set([...list, value])] : list.filter(v => v !== value);
function satRow(s) {
  const box = make('input', { type: 'checkbox', checked: shown.includes(s), onchange: () => { if (picked.groups.includes(s.group.id) && !box.checked && !picked.ids.includes(s.id)) { box.checked = true; $('satcount').textContent = s.group.name + ' 묶음을 먼저 꺼 주세요'; return; } picked.ids = ticked(picked.ids, s.id, box.checked); pickSats(); } });
  const go = make('button', { type: 'button', className: 'follow', textContent: s === sat ? '멈춤' : '따라가기', onclick: () => { if (sat === s) sat = null; else { if (!shown.includes(s)) picked.ids = ticked(picked.ids, s.id, true); sat = s; } pickSats(); } });
  return make('li', { className: 'row' }, make('label', { className: 'tick' }, box, make('span', { textContent: nameOf(s) }), go), s.label = make('small', { textContent: whereSat(s) }));
}
const whereSat = s => { const p = satelliteAt(s.gp, Date.now()); return `${Math.round(p.alt).toLocaleString()}km · ${p.lat.toFixed(1)}, ${p.lon.toFixed(1)}`; };
function showSats() {
  const words = $('satfind').value.trim(), top = $('gsats').scrollTop;
  for (const s of sats) s.label = null;
  $('satcount').textContent = satError || (sats.length ? shown.length.toLocaleString() + '기 표시 중' : '불러오는 중');
  if (words) {
    const found = findSats(sats, words);
    $('gsats').replaceChildren(...(found.length ? found.slice(0, 40).map(satRow) : [make('li', { className: 'soft', textContent: '찾지 못했어요. 영어 이름으로도 찾아보세요.' })]), ...(found.length > 40 ? [make('li', { className: 'soft', textContent: '외 ' + (found.length - 40).toLocaleString() + '기. 더 자세히 적어 보세요.' })] : []));
  } else {
    const named = sats.filter(s => picked.ids.includes(s.id) || s === sat);
    $('gsats').replaceChildren(...SATGROUPS.map(g => { const box = make('input', { type: 'checkbox', checked: picked.groups.includes(g.id), onchange: () => { picked.groups = ticked(picked.groups, g.id, box.checked); pickSats(); } }), dot = make('i'); dot.style.background = g.color; return make('li', {}, make('label', { className: 'row tick' }, box, dot, make('span', { textContent: g.name }), make('small', { textContent: (g.count || 0).toLocaleString() }))); }), ...named.map(satRow));
  }
  $('gsats').scrollTop = top;
}
$('satfind').oninput = showSats;
function satCommand(name, on) {
  showView('globe');
  if (!sats.length) return 'The satellites are still loading. Please try again in a moment.';
  const low = name.toLowerCase(), found = findSats(sats, name), group = SATGROUPS.find(g => low.includes(g.name) || g.also.test(low) && !/중국|국제/.test(low));
  $('satfind').value = '';
  if (!on && /^(모든\s*|전체\s*)?위성$/.test(low)) { picked.groups = []; picked.ids = []; pickSats(); return 'All satellites are hidden.'; }
  if (/^(모든\s*|전체\s*)?위성$/.test(low)) { if (!shown.length) picked.groups = ['station', 'korea', 'starlink']; pickSats(); return 'Here are the satellites.'; }
  if (group) { picked.groups = ticked(picked.groups, group.id, on); if (!on) picked.ids = picked.ids.filter(id => sats.find(s => s.id === id)?.group !== group); }
  else if (found.length) { for (const s of found.slice(0, 40)) picked.ids = ticked(picked.ids, s.id, on); }
  else return 'I could not find that satellite.';
  if (on) sat = group && group.id !== 'station' ? null : group ? sats.find(s => s.id === 25544) : found[0];
  pickSats();
  return on ? 'Here it is.' : 'Hidden.';
}
// one list with every working satellite; CelesTrak allows one download every two hours
async function loadSats() {
  const store = await caches.open('orbits').catch(() => null), kept = await store?.match('/active').catch(() => null), fresh = kept && Date.now() - load('orbitsat', 0) < 6 * 36e5;
  let list = fresh ? await kept.json().catch(() => null) : null;
  // a refused download is not repeated for two hours either, or the site blocks this address
  if (!list && Date.now() - load('orbitstried', 0) > 2 * 36e5) try {
    save('orbitstried', Date.now());
    const res = await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json', { signal: AbortSignal.timeout(40000) });
    if (!res.ok) throw new Error(res.status);
    const copy = res.clone(); list = await res.json(); await store?.put('/active', copy); save('orbitsat', Date.now());
  } catch (err) { console.warn('orbits', err); }
  if (!list) { list = await kept?.json().catch(() => null) || await fetch('/satellites.json').then(r => r.json()).catch(() => null); } // older orbits, a little less exact
  satError = list ? '' : '받지 못했어요'; if (!list) return showSats();
  for (const g of SATGROUPS) g.count = 0;
  const chosen = sat?.id;
  sats = list.map(gp => { const s = { id: gp.NORAD_CAT_ID, name: gp.OBJECT_NAME, gp }; s.group = SATGROUPS.find(g => g.has(s)); s.group.count++; return s; });
  sat = sats.find(s => s.id === chosen) || null;
  pickSats();
}
let satsAsked = 0, turn = 0;
// real heights would put the station on the ground and television satellites off the screen
const far = alt => 1.06 + 0.42 * Math.min(1, alt / 35786) ** 0.6;
function placeSat(s) { const p = satelliteAt(s.gp, Date.now()), c = Math.cos(p.lat * rad), k = far(p.alt); s.at = [c * Math.sin(p.lon * rad) * k, -Math.sin(p.lat * rad) * k, c * Math.cos(p.lon * rad) * k]; }
onOpen.globe = () => { if (!city) openCity(here); else showGlobeLists(); if (Date.now() - satsAsked > 36e5) { satsAsked = Date.now(); loadSats(); } };
$('globeform').onsubmit = async e => {
  e.preventDefault();
  const q = $('globefind').value.trim(), pair = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/); if (!q) return;
  if (pair && Math.abs(pair[1]) <= 90 && Math.abs(pair[2]) <= 180) return openCity({ name: q, latitude: +pair[1], longitude: +pair[2] });
  const s = await api('https://geocoding-api.open-meteo.com/v1/search?language=ko&count=1&name=' + encodeURIComponent(q)).then(r => r.results?.[0], () => null) || await findSpot(q).catch(() => null);
  if (!s) return $('gsky').textContent = '"' + q + '"을(를) 찾지 못했어요';
  $('globefind').value = ''; openCity({ name: s.name, country: s.country, latitude: s.latitude, longitude: s.longitude });
};
$('golakes').onclick = () => openCity({ name: '오대호', latitude: 45, longitude: -84.5, zoom: 3.4 });
const GREAT = [['슈피리어호', 47.6, -87.6], ['미시간호', 43.6, -87], ['휴런호', 44.9, -82.3], ['이리호', 42.2, -81.1], ['온타리오호', 43.65, -77.8]];
for (const b of document.querySelectorAll('[data-globe]')) b.onclick = () => { const k = b.dataset.globe; setGlobe[k] = !setGlobe[k]; b.setAttribute('aria-pressed', setGlobe[k]); };
draggable($('globetop'), (dx, dy) => { sat = null; toYaw = yaw -= dx * 0.005 / zoom; toTilt = tilt = Math.max(-1.5, Math.min(1.5, tilt + dy * 0.005 / zoom)); }, (x, y) => { let best = null, near = 14; for (const s of shown) if (s.on) { const d = Math.hypot(s.x - x, s.y - y); if (d < near) near = d, best = s; } if (best) { sat = sat === best ? null : best; showSats(); } });
$('globetop').addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.6, Math.min(4, zoom * Math.exp(-e.deltaY * 0.001))); }, { passive: false });
// drawn finer than the small earth on the first screen, because this one fills the screen and can be zoomed
function globeMap(size) {
  const c = document.createElement('canvas'); c.width = size; c.height = size / 2;
  const g = c.getContext('2d'), k = size / 360, path = line => { g.beginPath(); for (const [lon, lat] of line) g.lineTo((lon + 180) * k, (90 - lat) * k); };
  g.fillStyle = '#050f20'; g.fillRect(0, 0, size, size / 2); g.lineJoin = 'round';
  g.strokeStyle = '#0e4a6e'; g.lineWidth = size / 700; for (const l of LAND) { path(l); g.stroke(); } // shallow water
  g.fillStyle = '#0f4144'; g.strokeStyle = '#34d399'; g.lineWidth = size / 3400; for (const l of LAND) { path(l); g.fill(); g.stroke(); }
  g.strokeStyle = '#2f8f86'; g.lineWidth = size / 5000; for (const l of BORDERS) { path(l); g.stroke(); }
  g.fillStyle = '#0a4f86'; g.strokeStyle = '#38bdf8'; g.lineWidth = size / 4600; for (const l of LAKES) { path(l); g.fill(); g.stroke(); }
  return c;
}
const makeEarth = () => {
  const canvas = $('globeball'), gl = canvas.getContext('webgl'); if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; uniform vec2 span; void main(){v=p*span;gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, `precision highp float; varying vec2 v; uniform sampler2D map; uniform float yaw, tilt, grid;
void main(){ float d=length(v); if(d>1.){float g=exp(-(d-1.)*9.)*.55; gl_FragColor=vec4(vec3(.16,.42,.95)*g+vec3(.3,.1,.5)*g*max(0.,-v.x),g*.8);return;}
 vec3 n=vec3(v.x,-v.y,sqrt(1.-d*d)); float c=cos(tilt),s=sin(tilt); float y=n.y*c-n.z*s,z=n.z*c+n.y*s; c=cos(yaw);s=sin(yaw); vec3 q=vec3(n.x*c+z*s,y,z*c-n.x*s);
 float lat=asin(clamp(-q.y,-1.,1.)),lon=atan(q.x,q.z); vec3 k=texture2D(map,vec2(lon/6.2831853+.5,.5-lat/3.1415927)).rgb;
 float diff=max(0.,dot(n,normalize(vec3(.5,.45,.75)))),rim=pow(1.-n.z,2.6); vec2 e=abs(fract(vec2(lat,lon)*3.8197186+.5)-.5); float line=grid*max(smoothstep(.03,.0,e.x),smoothstep(.03,.0,e.y)*step(.15,cos(lat)));
 gl_FragColor=vec4(k*(.6+diff*1.1)+vec3(.08,.3,.42)*line*.5+mix(vec3(.45,.2,.95),vec3(.15,.62,.95),diff)*rim*.9,1.); }`]]) {
    const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s);
  }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, globeMap(Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE))));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const at = n => gl.getUniformLocation(program, n), where = { span: at('span'), yaw: at('yaw'), tilt: at('tilt'), grid: at('grid') };
  return R => {
    const k = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(where.span, w / 2 / (R * k), h / 2 / (R * k)); gl.uniform1f(where.yaw, yaw); gl.uniform1f(where.tilt, tilt); gl.uniform1f(where.grid, +setGlobe.grid); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};
let labelled = 0, earth;
function drawGlobe(ms, step) {
  if (sat?.gp) { const p = satelliteAt(sat.gp, Date.now()); toYaw = p.lon * rad; toTilt = Math.max(-1.2, Math.min(1.2, p.lat * rad)); }
  else if (setGlobe.spin && !pulled && !still) toYaw += 0.0015 * step;
  if (!pulled) { const d = Math.atan2(Math.sin(toYaw - yaw), Math.cos(toYaw - yaw)); yaw += d * 0.08; tilt += (toTilt - tilt) * 0.08; }
  const [g, w, h] = sharp($('globetop')), R = Math.min(w, h) * 0.38 * zoom;
  if (earth === undefined) earth = makeEarth(); // only when this screen is first opened
  earth?.(R);
  const spot = (lat, lon, far = 1) => { const c = Math.cos(lat * rad), p = turned([c * Math.sin(lon * rad), -Math.sin(lat * rad), c * Math.cos(lon * rad)], yaw, tilt), r = R * far; return [w / 2 + p[0] * r, h / 2 + p[1] * r, p[2] > 0 || Math.hypot(p[0], p[1]) * far > 1]; };
  g.font = '500 11px "JetBrains Mono","Noto Sans KR",monospace';
  for (const c of city && !CITIES().some(c => c.name === city.name) ? [...CITIES(), city] : CITIES()) {
    if (c.name === '오대호') continue; // has its own labels below
    const [x, y, seen] = spot(c.latitude, c.longitude); if (!seen) continue;
    g.fillStyle = c.name === city?.name ? '#38bdf8' : '#34d399'; g.beginPath(); g.arc(x, y, c.name === city?.name ? 4 : 2.5, 0, 7); g.fill();
    if (c.name === city?.name) { const k = still ? 0.4 : ms / 1400 % 1; g.strokeStyle = `rgba(56,189,248,${1 - k})`; g.beginPath(); g.arc(x, y, 5 + k * 14, 0, 7); g.stroke(); }
    g.fillStyle = '#edf2f7'; g.fillText(c.name, x + 9, y + (c.name === city?.name ? 14 : 2));
  }
  g.fillStyle = '#7dd3fc';
  for (const [name, lat, lon] of zoom > 1.7 ? GREAT : [['오대호', 45, -84.5]]) { const [x, y, seen] = spot(lat, lon); if (seen) { g.textAlign = 'center'; g.fillText(name, x, y); g.textAlign = 'start'; } }
  const relabel = ms - labelled > 1000; if (relabel) labelled = ms;
  // thousands of satellites: a slice of them is worked out in every frame, so each one is new about once a second
  for (let n = Math.ceil(shown.length / 30); n > 0; n--) { turn = (turn + 1) % shown.length; placeSat(shown[turn]); }
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
  for (const s of shown) {
    const [px, py, pz] = s.at, ax = px * cy - pz * sy, d = px * sy + pz * cy, ay = py * ct + d * st;
    s.on = d * ct - py * st > 0 || ax * ax + ay * ay > 1; s.x = w / 2 + ax * R; s.y = h / 2 + ay * R;
    if (!s.on || picked.ids.includes(s.id) || s === sat) continue;
    g.fillStyle = s.group.color; const size = s.group.count > 500 ? 1.6 : 3.2; g.fillRect(s.x - size / 2, s.y - size / 2, size, size);
  }
  for (const s of shown) if (picked.ids.includes(s.id) || s === sat) {
    placeSat(s);
    if (relabel && s.label) s.label.textContent = whereSat(s);
    if (setGlobe.orbits && 1440 / s.gp.MEAN_MOTION < 200 && (s === sat || picked.ids.length <= 8)) { // a television satellite stays over one place, so it has no track to draw
      g.strokeStyle = s === sat ? '#a855f7' : '#a855f766'; g.beginPath(); let pen = false;
      for (let m = -46; m <= 46; m += 1) { const q = satelliteAt(s.gp, Date.now() + m * 6e4), [ox, oy, on] = spot(q.lat, q.lon, far(q.alt)); if (on) pen ? g.lineTo(ox, oy) : g.moveTo(ox, oy); pen = on; }
      g.stroke();
    }
    if (!s.on) continue;
    g.fillStyle = s.group.color; g.save(); g.translate(s.x, s.y); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore(); g.fillStyle = '#edf2f7'; g.fillText(nameOf(s), s.x + 10, s.y + 4);
  }
  if (relabel) $('gtime').textContent = now24(offset);
}
let drawn = 0;
(function drawViews(ms = 0) {
  requestAnimationFrame(drawViews);
  if (view !== 'globe' && view !== 'brain' || ms - drawn < 30) return;
  const step = Math.min(4, (ms - drawn) / 16.7); drawn = ms;
  if (view === 'globe') drawGlobe(ms, step);
  else { if (!pulled && !still) by += 0.0016 * step; drawBrain(); }
})();
showRoutines(); saveEvents();

// ---- stock: official TradingView frames; the Korean exchange does not allow its prices in them, so those open at Naver
const widget = (name, options) => 'https://www.tradingview-widget.com/embed-widget/' + name + '/?locale=kr#' + encodeURIComponent(JSON.stringify({ width: '100%', height: '100%', colorTheme: 'dark', isTransparent: false, ...options }));
let charted = '';
function showChart(symbol) {
  if (symbol !== charted) { charted = symbol; const old = $('schart'), next = old.cloneNode(); next.src = widget('advanced-chart', { autosize: true, symbol, interval: 'D', theme: 'dark', style: '1', allow_symbol_change: true, timezone: 'Asia/Seoul' }); old.replaceWith(next); }
  for (const b of $('susa').children) b.setAttribute('aria-pressed', b.dataset.symbol === symbol);
}
const STOCKNEWS = { 한국: '코스피 OR 코스닥 증시', 미국: '뉴욕증시 OR 나스닥' };
function stockNews(which) {
  for (const b of $('stopics').children) b.setAttribute('aria-pressed', b.textContent === which);
  news($('snews'), STOCKNEWS[which], 12);
}
$('susa').append(...Object.entries(USA).map(([name, symbol]) => { const b = make('button', { className: 'chip', onclick: () => showChart(symbol) }, name); b.dataset.symbol = symbol; return b; }));
$('skorea').append(...Object.keys(KOREA).map(name => make('a', { className: 'chip', href: koreaStock(name), target: '_blank', rel: 'noopener' }, name + ' ↗')));
$('stopics').append(...Object.keys(STOCKNEWS).map(name => make('button', { className: 'chip', onclick: () => stockNews(name) }, name)));
$('stockform').onsubmit = e => { e.preventDefault(); const q = $('stockname').value.trim(); if (q) window.open(koreaStock(q), '_blank', 'noopener'); };
onOpen.stock = () => {
  if (!$('smarkets').src) $('smarkets').src = widget('market-overview', { dateRange: '1D', showChart: true, showSymbolLogo: true, tabs: [
    { title: '지수·환율', symbols: [['FOREXCOM:SPXUSD', 'S&P 500'], ['FOREXCOM:NSXUSD', '나스닥 100'], ['FOREXCOM:DJI', '다우'], ['AMEX:EWY', '한국 주식 ETF (미국 상장)'], ['FX_IDC:USDKRW', '달러/원'], ['FX_IDC:CADKRW', '캐나다 달러/원']].map(([s, d]) => ({ s, d })) },
    { title: '미국 주식', symbols: Object.entries(USA).map(([d, s]) => ({ s, d })) }] });
  if (!charted) showChart(USA.엔비디아);
  stockNews('한국');
};
