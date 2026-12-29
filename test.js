// node test.js
const assert = require('assert');
const src = require('fs').readFileSync(__dirname + '/voice.html', 'utf8');
const { makeClapDetector, afterWake, isBye } = new Function(
  src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { makeClapDetector, afterWake, isBye };')();
assert(isBye('굿바이 앤 굿나잇 도로시!', false));
assert(isBye('굿 나잇', true));
assert(!isBye('굿나잇', false), 'needs the name while waiting');
assert(!isBye('도로시 오늘 밤 날씨', false));

const Q = [0.005, 0.02], C = [0.2, 0.9], V = [0.15, 0.7];
const run = frames => { const d = makeClapDetector(); return frames.filter(f => d(...f)).length; };
const quiet = n => Array(n).fill(Q);
assert.equal(run([...quiet(3), C, ...quiet(5), C, ...quiet(3)]), 1, 'two claps');
assert.equal(run([...quiet(3), C, ...quiet(20)]), 0, 'one clap');
assert.equal(run([...quiet(3), C, ...quiet(30), C, ...quiet(3)]), 0, 'too far apart');
assert.equal(run([...quiet(3), ...Array(10).fill(V), ...quiet(5), ...Array(10).fill(V), ...quiet(3)]), 0, 'speech');

assert.equal(run([...quiet(5), V, V, C, Q, V, V, V, C, Q, ...quiet(3)]), 0, 'sharp consonants in speech');
assert.equal(afterWake('도로시,지금 몇 시야?'), '지금 몇 시야?');
assert.equal(afterWake('도로시야'), '');
assert.equal(afterWake('오늘 날씨 좋다'), null);
assert.equal(afterWake('도로시'), '');
assert(isBye('Goodbye and good night, Dorothy.', false));
const w = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { weatherPlace, placeNames };')();
assert.equal(w.weatherPlace('강릉군 관련 날씨 알려줘'), '강릉군');
assert.equal(w.weatherPlace('내일 서울 날씨 어때'), '서울');
assert.equal(w.weatherPlace('오늘 날씨 알려줘'), '');
assert.equal(w.weatherPlace('기분 어때'), null);
assert.equal(w.placeNames('강릉군')[0], '강릉');
assert.equal(w.weatherPlace('what is the weather in Seoul'), 'Seoul');
assert.equal(w.weatherPlace('Gangneung weather please'), 'Gangneung');
assert.equal(w.weatherPlace("what's the weather today"), '');
assert.equal(w.weatherPlace('how are you'), null);
assert.equal(afterWake('Dorothy, what time is it?'), 'what time is it?');
assert.equal(w.placeNames('Gangneung')[0], '강릉');
const { localCommand } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { localCommand };')();
assert.deepEqual(localCommand('Set a timer for 10 minutes.'), { type: 'timer', seconds: 600, amount: '10 minutes', label: '' });
assert.equal(localCommand('remind me in five minutes to drink water').label, 'drink water');
assert.equal(localCommand('Remind me to pay rent in an hour').label, 'pay rent');
assert.equal(localCommand('remind me to call mom').type, 'say');
assert.equal(localCommand('cancel the timer').type, 'cancel');
assert.equal(localCommand('Open YouTube.').url, 'https://www.youtube.com/');
assert.equal(localCommand('open constructor').type, 'say');
assert(localCommand('play lofi music on youtube').url.endsWith('search_query=lofi%20music'));
assert(localCommand('search for Gangneung food').url.startsWith('https://www.google.com/search?q='));
assert.equal(localCommand('what time is it'), null);
for (const said of ['Can you open up YouTube for me?', 'YouTube, open it.', 'Hey, open you tube']) assert.equal(localCommand(said).url, 'https://www.youtube.com/', said);
for (const said of ['Dorothy', 'Doroshi', 'Dorosi', 'Dorosee', 'Toroshi', 'Doris', 'Darcy', 'Dorothea']) assert.equal(afterWake('Hello ' + said + ', open YouTube'), 'open YouTube', said);
for (const said of ['the door is open', 'that was tasty', 'what is the policy', 'I said hello to him', 'history class']) assert.equal(afterWake(said), null, said);
assert.equal(afterWake('Hello Dolores, open YouTube'), 'open YouTube');
assert.equal(afterWake('Hey, tell me the time'), 'tell me the time');
assert.equal(afterWake('Hello.'), '');
for (const said of ['도로시', '도로 시', '드로시', '도로씨', '헬로우 도로시', '헤이', '하이', '헬로', '핼로', 'Hi', 'hello', '하이 도로시']) assert.equal(afterWake(said + ' 유튜브 열어 줘'), '유튜브 열어 줘', said);
for (const said of ['도로 시설 공사', '도로시설', '오늘 저녁 뭐 먹지', '하이마트 가자', '하이볼 마실래']) assert.equal(afterWake(said), null, said);
const secs = s => localCommand(s).seconds;
assert.equal(secs('10분 타이머 맞춰 줘'), 600);
assert.equal(secs('1시간 30분 뒤에 알려 줘'), 5400);
assert.equal(secs('한 시간 반 타이머'), 5400);
assert.equal(secs('삼십 분 후에 깨워 줘'), 1800);
assert.equal(localCommand('10분 뒤에 약 먹으라고 알려 줘').label, '10분 뒤에 약 먹으라고 알려 줘');
assert.equal(localCommand('10시 30분에 알람 맞춰 줘').type, 'say', 'clock time is not a countdown');
assert.equal(localCommand('타이머 취소해 줘').type, 'cancel');
for (const said of ['유튜브 열어 줘', 'YouTube 틀어 줘', '유튜브 좀 켜 봐']) assert.equal(localCommand(said).url, 'https://www.youtube.com/', said);
assert.equal(localCommand('유튜브에서 아이유 노래 틀어 줘').url, 'https://www.youtube.com/results?search_query=' + encodeURIComponent('아이유 노래'));
for (const [said, kind, place] of [['강릉 맛집 찾아 줘', '맛집', '강릉'], ['토론토 버스 정류장 찾아 줘', '정류장', '토론토'], ['근처 카페 보여줘', '카페', ''], ['이 지도에서 맛집 표시해 줘', '맛집', ''], ['여기 정류장 어디 있어', '정류장', ''], ['약국', '약국', ''], ['show me restaurants in toronto', '맛집', 'toronto'], ['find bus stops', '정류장', '']]) { const c = localCommand(said); assert.deepEqual([c?.type, c?.kind, c?.place], ['spots', kind, place], said); }
{ const { departureText } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { departureText };')(), now = Date.parse('2026-12-29T13:00:00Z'), go = (departure, more) => departureText({ routeShortName: '87', headsign: 'Aldwych', place: { departure }, ...more }, now, 'Asia/Seoul');
  assert.equal(go('2026-12-29T13:05:00Z', { realTime: true }), '87 · Aldwych · 5분 뒤 (실시간)'); assert.equal(go('2026-12-29T13:00:10Z'), '87 · Aldwych · 곧 출발');
  assert.equal(go('2026-12-29T14:30:00Z'), '87 · Aldwych · 23:30'); assert.match(go('2026-12-29T21:10:00Z'), /12\. 30\.? 06:10$/); assert.match(go('2026-12-29T13:05:00Z', { cancelled: true }), /운행 취소$/);
  assert.equal(go('2026-12-29T13:05:00Z', { routeShortName: '여수[여수]-주문진항[강릉]_01' }), 'Aldwych · 5분 뒤'); }
for (const said of ['구글에서 맛집 찾아 줘', '병원 예약해 줘', '유튜브에서 카페 음악 틀어 줘', '토론토 찾아 줘']) assert.notEqual(localCommand(said)?.type, 'spots', said);
assert.equal(localCommand('메모장 열어 줘').type, 'say');
for (const said of ['지금 몇 시야', '몇 시야?', '지금 시간 알려 줘', '몇시']) assert.equal(localCommand(said).reply, 'It is ' + new Date().toLocaleTimeString('en-US', { timeStyle: 'short' }) + '.', said);
for (const said of ['내일 회의 몇 시야', '시간 관리 어떻게 해', '강릉 날씨 알려 줘', '너는 누구야', '재밌는 얘기 해 줘']) assert.equal(localCommand(said), null, said);
assert.deepEqual(localCommand('할 일에 우유 사기 추가해 줘'), { type: 'todo', text: '우유 사기' });
assert.deepEqual(localCommand('견적서 보내기 할 일에 추가해 줘'), { type: 'todo', text: '견적서 보내기' });
assert.equal(localCommand('오늘 할 일 뭐 있어').type, 'todos');
const { sentences } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { sentences };')();
assert.deepEqual(sentences('It is 6.5 degrees. Take a coat!  Bye'), ['It is 6.5 degrees.', 'Take a coat!', 'Bye']);
for (const [said, open, place] of [['지도 보여 줘', true, ''], ['지도 전체 화면으로 해 줘', true, ''], ['지도 좀 크게 해 줘', true, ''], ['서울 지도 보여줘', true, '서울'], ['지도에서 가평 보여 줘', true, '가평'], ['지도 닫아 줘', false, ''], ['지도 꺼', false, '']]) assert.deepEqual(localCommand(said), { type: 'map', open, place }, said);
for (const [said, place] of [['지도에서 토론토로 가 줘', '토론토'], ['토론토로 가달라니깐', '토론토'], ['토론토로 이동해 줘', '토론토'], ['종로로 가 줘', '종로'], ['부산으로 가자', '부산']]) assert.deepEqual(localCommand(said), { type: 'map', open: true, place }, said);
for (const [said, place] of [['이 지도에서 토론토로 가줘?', '토론토'], ['이 지도에서 토론토로가 줘', '토론토'], ['지도에서 토론토 찾아 줘', '토론토'], ['도로시 토론토로 가 봐', '토론토'], ['토론토로 가', '토론토'], ['토론토로 좀 가 줄래', '토론토'], ['그 지도 뉴욕으로 옮겨줘', '뉴욕'], ['토론토로 이동', '토론토'], ['can you go to toronto', 'toronto'], ['take me to New York', 'new york'], ['go to toronto on the map', 'toronto']]) assert.deepEqual(localCommand(said), { type: 'map', open: true, place }, said);
for (const said of ['토론토 찾아 줘', '토론토 보여줘', '토론토 어디야']) { assert.deepEqual(localCommand(said, true), { type: 'map', open: true, place: '토론토' }, said); assert.notEqual(localCommand(said)?.type, 'map', said); }
for (const said of ['유튜브 열어 줘', '지도 닫아 줘', '지도 크게 보여 줘', '지금 몇 시야', '10분 타이머 맞춰 줘']) assert.deepEqual(localCommand(said, true), localCommand(said), said);
for (const said of ['다음으로 가 줘', '네이버로 가 줘', '내일 서울로 가는 기차 있어']) assert.notEqual(localCommand(said)?.type, 'map', said);
assert.notEqual(localCommand('네이버 지도 열어 줘')?.type, 'map');
assert.equal(localCommand('지도 교수님께 메일 어떻게 써'), null);
for (const [said, type, text] of [['상태 버튼 눌러 줘', 'press', '상태'], ['25분 눌러줘', 'press', '25분'], ['견적서 보내기 완료', 'done', '견적서 보내기'], ['견적서 보내기 완료했어', 'done', '견적서 보내기']]) assert.deepEqual(localCommand(said), { type, text }, said);
assert.equal(localCommand('프로젝트 완료 보고서 어떻게 써'), null);
const { closest } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { closest };')();
assert.equal(closest('견적서', ['견적서 보내기 삭제', '견적서 보내기', '메모'], s => s), '견적서 보내기');
assert.equal(closest('5분', ['25분', '5분'], s => s), '5분');
assert.equal(closest('없는거', ['메모'], s => s), undefined);
assert.deepEqual(localCommand('김사장님 견적은 삼백만원이라고 기억해 줘'), { type: 'fact', text: '김사장님 견적은 삼백만원' });
assert.deepEqual(localCommand('기록에서 견적 찾아 줘'), { type: 'notes', text: '견적' });
assert.equal(localCommand('기록 보여 줘').text, '');
assert.equal(localCommand('내가 전에 견적 얼마라고 했지'), null);
const { parseNotes, recall, kinOf, KIN, localCommand: mapWord } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { parseNotes, recall, kinOf, KIN, localCommand };')();
const kept = parseNotes('# 2026-12-28\n\n- 09:10 기억: 김사장님 견적은 삼백만원\n- 10:00 나: 오늘 날씨 어때\n  도로시: Clear.\n\n# 2026-12-29\n- 11:00 나: 유튜브 열어 줘\n');
assert.equal(kept[1], '2026-12-28 10:00 나: 오늘 날씨 어때 / 도로시: Clear.');
assert.deepEqual(recall('내가 전에 김사장님 견적 얼마라고 했지?', kept), [kept[0]]);
assert.deepEqual(recall('비행기 표', kept), []);
{ const l = ['2026-12-30 01:00 나: 와이프 노래 틀어 줘 / 도로시: Sure.', '2026-12-30 01:01 메모: 내 와이프 이름은 미나', '2026-12-30 01:02 나: 오늘 점심 추천 / 도로시: Soup.']; assert.equal(recall('아내 이름이 뭐야', l)[0], l[1]); assert.equal(recall('점심 뭐 먹지', l).length, 1); }
assert.deepEqual(localCommand('Can you open the map'), { type: 'map', open: true, place: '' });
assert.equal(localCommand('close the map').open, false);
assert.equal(localCommand('open google maps').type, 'open');
console.log('ok');
// the extra screens
{ const { memories, dayWords, isCorrection, learnedLines, chooseMemories, lessonsOf, stumbles } = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { memories, dayWords, isCorrection, learnedLines, chooseMemories, lessonsOf, stumbles };')();
  const day = parseNotes('# 2026-12-29\n- 09:00 기억: 대구 출신\n- 09:01 배움: 커피를 싫어함\n- 09:02 잊음: 대구 출신\n- 09:03 실수: 짧게 답한다\n- 10:00 나: 런던으로 갈 거야\n  도로시: Good.\n- 11:00 나: 메일 읽어 줘\n  도로시: Sent.\n- 11:05 나: 그 사람한테 삼백만원 보내야 하네\n- 11:20 나: 나는 짧은 답이 좋아\n- 11:21 나: 비밀번호는 1234\n# 2026-12-30\n- 09:00 나: 다음 날\n');
  assert.deepEqual(memories(day).map(m => m.kind + m.text), ['배움커피를 싫어함', '실수짧게 답한다']);
  assert.equal(memories([...day, '2026-12-30 09:00 기억: 대구 출신']).length, 3);
  assert.deepEqual(dayWords(day, '2026-12-29'), ['런던으로 갈 거야', '나는 짧은 답이 좋아']);
  for (const t of ['아니 그게 아니라 대중교통을 물었잖아', '아니아니 지역은 대전인데', '틀렸어 그거 말고', "that's wrong, I meant Toronto"]) assert(isCorrection(t), t);
  for (const t of ['아니요', '아니 괜찮아 그냥 둬', '토론토로 가 줘', '아니면 부산은 어때', 'no']) assert(!isCorrection(t), t);
  const known = [{ kind: '배움', text: '고양이를 키운다' }, { kind: '기억', text: '대구 출신' }];
  assert.deepEqual(lessonsOf('FACT 사용자는 커피를 싫어한다\nUPDATE 1: 고양이를 키운다 → 사용자는 개를 키운다\nUPDATE 2: 부산 출신이다\nUPDATE 9: 없는 번호다\nFACT 지도 열어 줘\nFACT 사용자는 토론토에 대해 물어본다\nFACT 사용자는 교통 상황과 뉴스를 원한다\nNONE\n그냥 문장이다', known), { add: ['사용자는 커피를 싫어한다', '사용자는 개를 키운다', '부산 출신이다'], drop: ['고양이를 키운다'] });
  const many = Array.from({ length: 50 }, (_, i) => ({ line: '2026-12-01 09:00 배움: ' + (i ? '사실 ' + i : '런던으로 이사한다') }));
  const chosen = chooseMemories(many, '런던 이사 언제야', 10); assert.equal(chosen.length, 10); assert.equal(chosen[0], many[0]); assert.equal(chosen[9], many[49]);
  assert.deepEqual(stumbles(parseNotes('# 2026-12-29\n- 09:00 나: 엑셀 열어 줘\n  도로시: I am afraid I cannot do that yet.\n- 09:01 나: 지도 열어 줘\n  도로시: Here is the map.\n')), [{ text: '엑셀 열어 줘', day: '12-29' }]);
  assert.deepEqual(learnedLines('- 대구 출신이다.\nNONE\n2. 메일을 기다린다\n'), ['대구 출신이다.']); }
const v = new Function(src.split('// LOGIC-START')[1].split('// LOGIC-END')[0] + require('fs').readFileSync(__dirname + '/views.js', 'utf8').split('// LOGIC-START')[1].split('// LOGIC-END')[0] + 'return { speakTo, sajuCommand, birthIn, birthOf, controlWish, worthKeeping, topicsOf, topicFile, eventCommand, memoCommand, routineCommand, unfinished, homeOf, linkCommand, readCalendar, eventsBetween, daysAsked, agendaCommand, unnamed, isScrap, brainCommand, tellCommand, guideCommand, lookCommand, isHush, isEcho, betterWords, leansOn, timesCommand, minutesUntil, misheard, docCommand, chooseDoc, coverNumbers, openWord, ruleFailed, searchResults, prayerWords, verseCommand, verseAloud, TRANSIT, transitAt, transitSummary, viewCommand, satelliteAt, isDue, dayOf, splitNote, forMuse, findAnswer, actionOf, museRequest, findSats, SATGROUPS, isFiller };')();
for (const [said, view] of [['시스템 열어 줘', 'system'], ['브레인으로 이동해 줘', 'brain'], ['지구본 보여줘', 'globe'], ['3D 지구 보여줘', 'globe'], ['데일리 화면 열어줘', 'daily'], ['동네 소식 보여줘', 'local'], ['컨트롤 룸으로 돌아가', ''], ['open brain', 'brain'], ['go to the system', 'system']]) assert.deepEqual(v.viewCommand(said), { type: 'view', view }, said);
for (const said of ['유튜브 열어 줘', '지도 열어 줘', '시스템이 뭐야', '브레인 영상 틀어 줘', '일정 추가해 줘']) assert.equal(v.viewCommand(said), null, said);
for (const said of ['브리핑 해 줘', '오늘 브리핑 읽어줘', '브리핑']) assert.equal(v.viewCommand(said)?.type, 'briefing', said);
const gk = v.satelliteAt({ EPOCH: '2026-12-24T09:36:59.463072', MEAN_MOTION: 1.00269854, ECCENTRICITY: 3.348e-5, INCLINATION: 0.0507, RA_OF_ASC_NODE: 160.879, ARG_OF_PERICENTER: 116.7289, MEAN_ANOMALY: 87.8311, MEAN_MOTION_DOT: -3.33e-6 }, Date.UTC(2026, 11, 29, 12));
assert(Math.abs(gk.lon - 128.2) < 0.3 && Math.abs(gk.lat) < 0.2 && Math.abs(gk.alt - 35793) < 60, 'Cheollian 2A stays over 128.2 east: ' + JSON.stringify(gk));
const at = (h, m) => new Date(2026, 11, 29, h, m);
assert(v.isDue('07:30', '', at(7, 30)) && v.isDue('07:30', '2026-12-28', at(7, 39)));
assert(!v.isDue('07:30', '2026-12-29', at(7, 31)) && !v.isDue('07:30', '', at(7, 29)) && !v.isDue('07:30', '', at(9, 0)));
const q = v.splitNote('2026-12-29 19:40 나: 회의는 몇 시: 확인 / 도로시: At eight.');
assert.deepEqual([q.day, q.time, q.who, q.text, q.reply], ['2026-12-29', '19:40', '나', '회의는 몇 시: 확인', 'At eight.']);
{ const raw = ['2026-12-30 01:00 나: 불 켜 줘 / 도로시: Done.', '2026-12-30 01:01 메모: 동생은 부산에 산다', '2026-12-30 01:02 기억: 부산 회의', '2026-12-30 01:03 기억: 틀린 것', '2026-12-30 01:04 잊음: 틀린 것', '2026-12-30 01:05 배움: 커피를 좋아한다'], items = v.worthKeeping(raw);
  assert.deepEqual(items.map(i => i.text), ['동생은 부산에 산다', '부산 회의', '커피를 좋아한다']);
  const t = v.topicsOf('TOPIC 가족\nSUM 동생은 부산에 산다.\nITEMS 1\nLINKS 일, 없는것\nTOPIC: 일/회의\nSUM 회의.\nITEMS 2, 9\nLINKS -\nTOPIC 빈 것\nSUM x\nITEMS 77', items);
  assert.deepEqual(t.map(x => [x.title, x.items.length, x.links]), [['가족', 1, []], ['일 회의', 1, []], ['기타', 1, []]]); assert.equal(t[0].sum, '동생은 부산에 산다.'); assert.deepEqual(v.topicsOf('sorry', items), []);
  assert.deepEqual(v.topicsOf('TOPIC A\nITEMS 1,2\nTOPIC B\nITEMS 2,3', items).map(x => x.links), [['B'], ['A']]); assert.ok(v.topicFile(t[0]).startsWith('---\ndorothy: auto\n---\n# 가족') && v.topicFile(t[0]).includes('([[2026-12-30]] 01:01)')); }
const goes = said => v.forMuse(said, v.viewCommand(said) || localCommand(said));
for (const said of ['메일 확인해 줘', '새 메일 찾아 줘', '오늘 일정 알려줘', '오후 일정 알려 줘', '전기차 보조금 조사해 줘', '강릉 숙소 비교해 줘', '내일 회의 몇 시야', 'check my email', 'research electric cars']) assert(goes(said), 'to Muse: ' + said);
for (const [said, topic] of [['오늘 뉴스 뭐야', ''], ['뉴스 알려줘', ''], ['강릉 뉴스 읽어 줘', '강릉'], ['오늘 경제 뉴스 요약해 줘', '경제'], ['what is the news today', '']]) assert.deepEqual(v.viewCommand(said), { type: 'news', topic }, said);
for (const said of ['유튜브에서 뉴스 틀어 줘', '2번 뉴스가 무슨 뜻이야', '첫 번째 뉴스 알려줘']) assert.equal(v.viewCommand(said), null, said);
for (const said of ['브래인 페이지 열어줘', '브레인 화면 보여 줘', 'open the brain page']) assert.deepEqual(v.viewCommand(said), { type: 'view', view: 'brain' }, said);
for (const said of ['ok Close the this page', '이 페이지 닫아 줘', 'close this page']) assert.deepEqual(v.viewCommand(said), { type: 'close' }, said);
for (const [said, name, add] of [['파리 도시 목록에 추가해 줘', '파리', true], ['내 도시에 부산 추가해 줘', '부산', true], ['도시에서 시드니 빼 줘', '시드니', false], ['런던을 도시 목록에서 지워 줘', '런던', false]]) assert.deepEqual(v.viewCommand(said), { type: 'city', name, add }, said);
for (const [said, place] of [['토론토 대중교통 상황이 어떠냐고', '토론토'], ['토론토 지하철 지금 정상 운행해?', '토론토'], ['지하철 상황 어때', ''], ['오늘 서울 버스 파업이야?', '서울'], ['how is public transit in toronto', 'toronto'], ['is the ttc running', '']]) assert.deepEqual(v.viewCommand(said), { type: 'transit', place }, said);
for (const said of ['토론토 버스 정류장 찾아 줘', '토론토 날씨 어때', '지하철 뉴스 알려 줘']) assert.notEqual(v.viewCommand(said)?.type, 'transit', said);
assert.deepEqual(v.actionOf('ACTION transit 토론토'), { type: 'transit', place: '토론토' });
{ const [toronto, london, newyork, tokyo] = v.TRANSIT, say = (c, d) => v.transitSummary(c.city, c.read(d, 5000)), slow = { route: '1', effectDesc: 'Reduced Speed Zone', activePeriodGroup: ['Current'] }, shut = { route: '2', effectDesc: 'No service', headerText: 'Line 2: No service at Kipling', activePeriodGroup: ['Current'] };
  assert.equal(say(toronto, { routes: [slow, slow] }), 'Toronto transit reports no unplanned problems right now. Subway line 1 is slower than usual on 2 stretches because of track work.');
  assert.match(say(toronto, { routes: [slow, shut, { ...shut, activePeriodGroup: ['Future'] }], accessibility: [{}] }), /^Toronto transit has 1 service alert right now\. Line 2: No service at Kipling\. Subway line 1 .* 1 stretch .* 1 elevator or escalator is out/);
  assert.match(say(london, [{ name: 'Jubilee', lineStatuses: [{ statusSeverity: 6, statusSeverityDescription: 'Severe Delays' }] }, { name: 'Victoria', lineStatuses: [{ statusSeverity: 10 }] }]), /1 service alert right now\. Jubilee line: severe delays\. The other/);
  const ny = (type, end) => ({ alert: { active_period: [{ start: 1, end }], 'transit_realtime.mercury_alert': { alert_type: type }, header_text: { translation: [{ text: '[2] trains are late' }] } } });
  assert.equal(say(newyork, { entity: [ny('Delays'), ny('Delays', 4), ny('Planned - Stops Skipped')] }), 'New York transit has 1 service alert right now. 2 trains are late. There is 1 planned subway change as well.');
  assert.match(say(tokyo, [{ 'owl:sameAs': 'x.Toei.Mita', 'odpt:trainInformationText': { ja: '現在、１５分以上の遅延はありません。' } }]), /no unplanned problems.*Toei/);
  assert.equal(v.transitAt({ latitude: 43.6532, longitude: -79.3832 }).city, 'Toronto'); assert.equal(v.transitAt({ latitude: 37.57, longitude: 126.98 }), undefined); }
for (const said of ['주식 페이지 열어 줘', '주식 화면 보여줘', '미국 주식 보여 줘', '오늘 증시 어때', 'open stocks']) assert.deepEqual(v.viewCommand(said), { type: 'view', view: 'stock' }, said);
{ const calm = t => /죽고 싶/.test(t), ask = t => v.verseCommand(t, calm);
  for (const [said, text] of [['요즘 너무 불안해 말씀 하나 알려 줘', '요즘 너무 불안해'], ['말씀책방에서 돈 걱정될 때 읽을 구절 찾아줘', '돈 걱정될 때 읽을'], ['오늘의 말씀 알려 줘', ''], ['위로 되는 성경 구절 추천해 줘', ''], ['도로시 외로울 때 말씀 들려줘', '외로울 때']]) assert.deepEqual(ask(said), { type: 'verse', text }, said);
  assert.deepEqual(ask('시편 23편 1절 읽어 줘'), { type: 'verse', ref: '시편 23:1' }); assert.deepEqual(ask('다른 말씀 줘'), { type: 'verse', again: true }); assert.equal(ask('죽고 싶어').crisis, true);
  for (const said of ['천천히 말씀해 주세요', '부모님 말씀이야', '지도 열어 줘', '뮤즈한테 말씀 찾아 달라고 해', '강남역 2장 주문해', '교수님이 말씀하신 거 적어 줘']) assert.equal(ask(said), null, said);
  assert.equal(v.verseCommand('말씀 하나 알려 줘', null), null);
  for (const [said, text] of [['요즘 너무 불안한데 기도해 줘', '요즘 너무 불안한데'], ['도로시 기도해 줘', ''], ['이 말씀으로 기도문 써 줘', ''], ['엄마를 위해 기도해 주세요', '엄마를 위해'], ['기도문도 줘', '']]) assert.deepEqual(ask(said), { type: 'verse', pray: true, text }, said);
  for (const said of ['기도 시간 알려 줘', '할 일에 기도 추가해 줘', '10분 기도 타이머 맞춰 줘', '기도회 일정 알려 줘', '뮤즈한테 기도문 써 줘']) assert.equal(ask(said), null, said);
  for (const [a, b] of [['요즘 불안한데', '요즘 불안합니다'], ['너무 힘든데', '너무 힘듭니다'], ['마음이 무거운데', '마음이 무겁습니다'], ['쉬고 싶은데', '쉬고 싶습니다'], ['토론토로 가는데', '토론토로 갑니다'], ['엄마가 수술해서', '엄마가 수술해요'], ['돈 걱정이야', '돈 걱정이에요'], ['시험 때문에', ''], ['아빠를 위해', '']]) assert.equal(v.prayerWords(a), b);
  assert.equal(v.verseAloud('하나님 아버지, 내 말.\n\n주신 말씀\n\n기도.\n이름으로 기도드립니다. 아멘.', {}), '기도.\n이름으로 기도드립니다. 아멘.');
  const en = { '시편 23:1': 'Psalm 23, verse 1. Shepherd.' };
  assert.equal(v.verseAloud('“나의 목자시니”\n시편 23:1\n\n풀이', en), en['시편 23:1']); assert.match(v.verseAloud('상담전화 109, 24시간\n\n“글”\n시편 23:1', en), /one zero nine.*Shepherd/); assert.match(v.verseAloud('시편 119:200 구절은 말씀책방에 없어요.', en), /not in your app/); assert.match(v.verseAloud('“글”\n시편 1:1', en), /on the screen/); }
for (const [said, from, to] of [['도로시 토론토 칼리지역에서 핀치역까지 어떻게 갈 수 있어', '토론토 칼리지역', '핀치역'], ['서울역에서 강남역 가는 길 알려 줘', '서울역', '강남역'], ['서울역에서 강남역까지 얼마나 걸려', '서울역', '강남역'], ['how do i get from union station to finch station', 'union station', 'finch station']]) assert.deepEqual([v.viewCommand(said), v.forMuse(said, v.viewCommand(said))], [{ type: 'route', from, to }, v.forMuse('지도 열어 줘', { type: 'map' })], said);
for (const said of ['지도에서 토론토로 가 줘', '유튜브에서 노래 틀어 줘', '도시에서 시드니 빼 줘', '이 지도에서 맛집 찾아 줘']) assert.notEqual(v.viewCommand(said)?.type, 'route', said);
assert.deepEqual(v.actionOf('ACTION route 서울역 -> 강남역'), { type: 'route', from: '서울역', to: '강남역' });
for (const said of ['엔비디아 주가 알려 줘', '엔비디아 지금 주식 차트 오픈 해줘', '엔비디아 차트 열어줘', '도로시 엔비디아 차트']) assert.deepEqual(v.viewCommand(v.openWord(said)), { type: 'stock', symbol: 'NASDAQ:NVDA' }, said);
assert.deepEqual(v.viewCommand(v.openWord('삼성전자 주식 차트 오픈해 줘')), { type: 'stock', korean: '삼성전자' }); for (const [said, korean] of [['아니 이 페이지에서 도로 아니 skt 주식을 알려 달라고', 'SKT'], ['sk 하이닉스 주식 알려 줘', 'SK하이닉스'], ['지 안에서 sk 하이닉스 주식 보여줄 수 있잖아 검색할 수 있잖아', 'SK하이닉스']]) assert.deepEqual(v.viewCommand(said), { type: 'stock', korean }, said);
assert.equal(v.viewCommand('팔란티어 차트 열어 줘').symbol, 'NASDAQ:PLTR'); assert.equal(v.openWord('가게 오픈 시간 알려 줘'), '가게 오픈 시간 알려 줘');
assert.deepEqual(v.actionOf('ACTION system'), { type: 'view', view: 'system' }); assert.deepEqual(v.actionOf('ACTION stock NASDAQ:PLTR'), { type: 'stock', symbol: 'NASDAQ:PLTR' }); assert.deepEqual(v.actionOf('ACTION stock 한화에어로스페이스'), { type: 'stock', korean: '한화에어로스페이스' }); assert.deepEqual(v.actionOf('ACTION stock KRX:005930'), { type: 'view', view: 'stock' });
assert(v.ruleFailed('어떤 카페가 제일 유명해?', ['“어떤 카페가 가장 유명해” → 유명한 곳을 찾는다'])); assert(!v.ruleFailed('근처 카페 찾아 줘', ['“어떤 카페가 가장 유명해” → 유명한 곳을 찾는다'])); assert(!v.ruleFailed('10분 타이머', ['옛날 노트']));
assert.equal(v.viewCommand('삼성전자 주가 얼마야').korean, '삼성전자'); assert.equal(v.viewCommand('한화 주가 보여 줘'), null);
assert.equal(v.viewCommand('주식 뉴스 알려 줘').type, 'news');
{ const r = v.searchResults('### A\nSource: https://a.com/x\nSummary: one\ntwo\n\n---\n\n### Ad\nSource: https://www.bing.com/aclick?ld=1\nSummary: buy\n\n---\n\n### B\nSource: javascript:alert(1)\nSummary: bad'); assert.deepEqual(r, [{ title: 'A', url: 'https://a.com/x', words: 'one\ntwo' }]); }
for (const said of ['계약서 검토해 줘', '임대차 계약서에서 위험한 거 알려 줘', '이 파일 세 줄로 요약해 줘', '서류 틀린 글자 찾아서 확인해 줘']) assert.equal(v.docCommand(said)?.type, 'doc', said);
assert.equal(v.docCommand('서류 뭐 있어').list, true); assert.equal(v.docCommand('3조가 무슨 뜻이야', 'a.pdf').type, 'doc');
for (const said of ['메일 온 서류 확인해 줘', '3조가 무슨 뜻이야', '파일 열어 줘', '뮤즈한테 보고서 요약해 달라고 해', '오늘 날씨 알려 줘']) assert.equal(v.docCommand(said), null, said);
{ const names = ['임대차계약서.pdf', '사무실 견적서.xlsx', '용역 계약서 2차.docx']; assert.equal(v.chooseDoc(names, '견적서 확인해 줘'), names[1]); assert.equal(v.chooseDoc(names, '임대차 계약서 검토해 줘'), names[0]); assert.equal(v.chooseDoc(names, '계약서 검토해 줘'), null); assert.equal(v.chooseDoc(names, '방금 넣은 서류 검토해 줘'), names[0]); assert.equal(v.chooseDoc(['a.pdf'], '검토'), 'a.pdf'); }
assert.equal(v.coverNumbers('900101-1234567, 110-123-456789, 1234-5678-9012-3456, 2026-12-29, 3,500,000원'), '●●●, ●●●, ●●●, 2026-12-29, 3,500,000원');
for (const [said, want] of [['다음 버스는 몇 시에 있어', { ride: '버스' }], ['10:14 분 뒤엔 몇시에 버스가 있어?', { ride: '버스', hour: 10, minute: 14, half: '' }], ['오후 3시 반 이후 기차는 언제 있어', { ride: '기차', hour: 3, minute: 30, half: 'pm' }]]) assert.deepEqual(v.timesCommand(said), { type: 'times', ...want }, said);
for (const said of ['지금 몇 시야', '버스 운행 상황 어때', '다음 회의 언제야', '지금 ttc 컨디션이 어때', '10분 타이머', '막차 버스 몇 시야', '토론토에서 해밀턴 가는 버스 몇 시에 있어']) assert.equal(v.timesCommand(said), null, said);
assert.deepEqual(v.viewCommand('토론토에서 해밀턴 가는 버스 스케줄이 몇 시 몇 시 몇 시에 있어'), { type: 'route', from: '토론토', to: '해밀턴', times: true, ride: '버스' }); assert.equal(v.viewCommand('토론토에서 해밀턴으로 가려면 어떻게 해야 돼').times, undefined);
assert.equal(v.minutesUntil({ hour: 10, minute: 14, half: '' }, 9 * 60 + 39), 35); assert.equal(v.minutesUntil({ hour: 3, minute: 0, half: '' }, 14 * 60), 60); assert.equal(v.minutesUntil({ hour: 9, minute: 0, half: 'am' }, 10 * 60), 1380); assert.equal(v.minutesUntil({ hour: 15, minute: 0, half: '' }, 14 * 60), 60);
for (const said of ['그럼 기차는?', '거기 날씨는 어때', '테슬라는?', '아니 이 페이지에서', '왜 그런 거야']) assert(v.leansOn(said, null, null), said);
assert(!v.leansOn('엔비디아 차트 보여 줘', { type: 'stock' }, null)); assert(!v.leansOn('서울 날씨 어때', null, '서울')); assert(v.leansOn('거기 날씨 어때', null, '')); assert(!v.leansOn('다음 버스 몇 시야', { type: 'times' }, null)); assert(!v.leansOn('10분 타이머', { type: 'timer' }, null));
assert.equal(v.viewCommand('새로운 이야기 하자').type, 'fresh'); assert.equal(v.viewCommand('토론토에서 해밀턴으로 가는 기차는 어떻게 타야 돼').ride, '기차');
for (const said of ['그만', '잠깐만요', '도로시 그만', 'stop', 'Wait!', '됐어']) assert(v.isHush(said), said); for (const said of ['그만두면 어떻게 돼', '5분 뒤에 멈춰 줘', 'bus stop near me']) assert(!v.isHush(said), said);
const told = 'The next departures to Hamilton: bus 16 at 10:30 AM, bus FlixBus 2702 at 11:00 AM.';
for (const said of ['the next departures to Hamilton', 'departures to Hamilton bus 16 at']) assert(v.isEcho(said, told), said); for (const said of ['그럼 기차는', 'what about the train', 'tell me the weather in Hamilton', '아니 그거 말고']) assert(!v.isEcho(said, told), said);
assert.equal(v.betterWords('왓 이즈 더 웨더', { text: 'What is the weather?', language: 'en', confidence: 0.9 }), 'What is the weather?'); assert.equal(v.betterWords('도로시', { text: 'トロシリ', language: 'ja', confidence: 0.87 }), '도로시'); assert.equal(v.betterWords('그만', null), '그만'); assert.equal(v.weatherPlace?.('거기 날씨 어때') ?? '', '');
for (const said of ['글로벌 페이지', '글로벌 페이지 열어 줘', '글로벌 페이지로 가 줘', 'Glover page', 'global', 'open the global page', 'go to globe', '아니 지구본 나오는 화면 말이야', '지구본']) assert.deepEqual(v.viewCommand(said), { type: 'view', view: 'globe' }, said);
for (const said of ['글로벌 뉴스 알려 줘', '글로벌 기업이 뭐야', 'global warming', '오늘 일정 뭐야']) assert.notEqual(v.viewCommand(said)?.view, 'globe', said);
for (const said of ['눈 떠', '도로시 눈 떠 봐', '캠 켜 줘', '카메라 좀 켜줘', 'open your eyes', 'turn on the camera']) assert.deepEqual(v.lookCommand(said, false), { type: 'eye', on: true }, said); for (const said of ['눈 감아', '카메라 꺼 줘', 'close your eyes']) assert.deepEqual(v.lookCommand(said, true), { type: 'eye', on: false }, said);
for (const said of ['이거 뭐야', '이게 뭐로 보여?', '이거 읽어 줘', '내가 뭐 들고 있어', '나 뭐 입고 있어', '이거 기억나?', '이건 어떻게 써', 'what is this', 'can you see it', '이거 내 거 맞아?']) assert.deepEqual(v.lookCommand(said, true), { type: 'look', text: said }, said);
for (const said of ['이건 내 약통이야', '이거 기억해', '이 컵은 우리 엄마 거야', 'this is my favorite mug']) assert.equal(v.lookCommand(said, true)?.learn, true, said);
for (const said of ['엔비디아 차트 보여 줘', '토론토 날씨', '고마워', '이 화면 닫아', '오늘 일정 뭐야', '한번 해 봐']) assert.equal(v.lookCommand(said, true), null, said); for (const said of ['이거 뭐야', '이건 내 약통이야', '눈이 아파', '토론토에 눈 와?']) assert.equal(v.lookCommand(said, false), null, said); assert.equal(v.lookCommand('내가 보여 줄게', false).type, 'look');
for (const said of ['레시피 김치찌개', '그래서 레시피 알려 달라고', '계란찜 만드는 법 알려 줘', '김치찌개 어떻게 끓여', 'kimchi stew recipe', 'how do I make pancakes']) assert.equal(v.guideCommand(said)?.type, 'guide', said); for (const said of ['유튜브에서 김치찌개 레시피 틀어 줘', '토론토 가는 법', '김치찌개 맛집', '김치찌개 먹고 싶다']) assert.equal(v.guideCommand(said), null, said);
for (const [said, n] of [['내용 알려 줘', 0], ['제목만 읽지 말고 내용까지 읽어 줘', 0], ['두 번째 거 자세히 알려 줘', 2], ['첫 번째 걸로 알려 줘', 1], ['3번 읽어 줘', 3], ['그 기사 내용 알려 줘', 0], ['자세히', 0], ['read the second one', 2]]) assert.deepEqual(v.tellCommand(said, true), { type: 'tell', n }, said);
assert.deepEqual(v.tellCommand('해밀턴 뉴스 내용 알려 줘', true), { type: 'tell', n: 0, news: true, topic: '해밀턴' }); assert.deepEqual(v.tellCommand('오늘 뉴스 내용까지 읽어 줘', false), { type: 'tell', n: 0, news: true, topic: '' });
for (const said of ['회의 내용 알려 줘', '두 번째 할 일 알려 줘', '토론토 날씨 알려 줘', '오늘 뉴스 뭐야', '양자역학 자세히 설명해 줘', '고마워']) assert.equal(v.tellCommand(said, true), null, said); assert.equal(v.tellCommand('내용 알려 줘', false), null);
for (const said of ['브레인 가서 내용 보여 줘', '기억한 내용 보여 줘', '기억해 내용 보여 줘', '나에 대해 뭐 알아', '뭐 기억하고 있어', '내 브레인 내용 알려 줘']) assert.equal(v.brainCommand(said, false)?.type, 'brain', said); assert.equal(v.brainCommand('내용 알려 줘', true).type, 'brain');
for (const said of ['브레인 열어 줘', '나는 커피 싫어해 기억해 줘', '내용 알려 줘', '토론토에 대해 알려 줘', '이거 기억해']) assert.equal(v.brainCommand(said, false), null, said);
for (const said of ['시드니로 가 줘', '아니 시드니로가 달라고']) assert.deepEqual(localCommand(said, true), { type: 'map', open: true, place: '시드니' }, said);
for (const said of ['메인 홈페이지로가', '메인 홈페이지로 가 줘', '아니 컨트롤 룸으로가 메인으로가 메인 홈페이지 메인 홈페이지로가', '메인 화면', '홈으로 돌아가']) assert.deepEqual(v.viewCommand(said), { type: 'view', view: '' }, said);
for (const said of ['스톱 페이지로 가 줘', '메인 홈페이지로가']) assert.equal(localCommand(said, true), null, said);
assert.deepEqual(['도로시', '도로시야!', '도로시지도 열어 줘', '도로시 날씨 어때', '지도 열어 줘'].map(v.unnamed), ['', '', '지도 열어 줘', '날씨 어때', '지도 열어 줘']); assert(v.isScrap('다')); for (const said of ['왜', '응', '네', '서울', 'no']) assert(!v.isScrap(said), said);
for (const said of ['나 내일 스케줄 뭐 있어', '나 스케줄 뭐 있어?', '오늘 일정 뭐야', '내 캘린더 확인해 줘', '이번 주 약속 있어?', 'what is my schedule today']) assert.equal(v.agendaCommand(said)?.type, 'agenda', said);
for (const said of ['다음 스케줄이 뭐야', '버스 스케줄 알려 줘', '토론토에서 해밀턴 가는 스케줄 뭐 있어', '3시에 회의 일정 추가해 줘', '일정 페이지 열어 줘', '뮤즈한테 내 일정 물어봐', '내일 날씨 어때']) assert.equal(v.agendaCommand(said), null, said);
for (const [said, type] of [['캘린더 연결해 줘', 'connect'], ['지금 뭐 연결돼 있어', 'links'], ['노션 확인해 줘', 'nolink']]) assert.equal(v.linkCommand(said)?.type, type, said); for (const said of ['노션이 뭐야', '내 캘린더 확인해 줘', '스포티파이 주가 알려 줘', '연결']) assert.equal(v.linkCommand(said), null, said);
{ const cal = body => v.readCalendar('BEGIN:VCALENDAR\r\n' + body.map(b => 'BEGIN:VEVENT\r\n' + b.join('\r\n') + '\r\nEND:VEVENT\r\n').join('') + 'END:VCALENDAR');
  const on = (events, y, m, d, days = 1) => v.eventsBetween(events, +new Date(y, m - 1, d), +new Date(y, m - 1, d + days)).map(e => e.title);
  const c = cal([['UID:1', 'DTSTART:20261230T150000', 'DTEND:20261230T160000', 'SUMMARY:치과\\, 2층 아주 긴', '  제목'], ['UID:2', 'DTSTART;VALUE=DATE:20261231', 'DTEND;VALUE=DATE:20270102', 'SUMMARY:여행'],
    ['UID:3', 'DTSTART:20261201T090000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH', 'EXDATE:20261231T090000', 'SUMMARY:회의'], ['UID:3', 'RECURRENCE-ID:20270105T090000', 'DTSTART:20270106T090000', 'SUMMARY:옮긴 회의'],
    ['UID:4', 'DTSTART:20261228T080000', 'RRULE:FREQ=DAILY;COUNT=3', 'SUMMARY:약'], ['UID:5', 'DTSTART:20260131T070000', 'RRULE:FREQ=MONTHLY;BYDAY=-1SA', 'SUMMARY:모임'], ['UID:6', 'STATUS:CANCELLED', 'DTSTART:20261230T100000', 'SUMMARY:취소됨'], ['UID:7', 'DTSTART;VALUE=DATE:19900102', 'RRULE:FREQ=YEARLY', 'SUMMARY:생일']]);
  assert.deepEqual(on(c, 2026, 12, 30), ['약', '치과, 2층 아주 긴 제목']); assert.deepEqual(on(c, 2026, 12, 31), ['여행']); assert.deepEqual(on(c, 2027, 1, 1), ['여행']); assert.deepEqual(on(c, 2027, 1, 2), ['생일']);
  assert.deepEqual(on(c, 2027, 1, 5), []); assert.deepEqual(on(c, 2027, 1, 6), ['옮긴 회의']); assert.deepEqual(on(c, 2027, 1, 7), ['회의']); assert.deepEqual(on(c, 2027, 1, 30), ['모임']);
  const far = cal([['UID:8', 'DTSTART;TZID=America/Toronto:20270104T200000', 'RRULE:FREQ=WEEKLY;UNTIL=20270112T010000Z', 'SUMMARY:통화'], ['UID:9', 'DTSTART:20270701T120000Z', 'SUMMARY:비행']]);
  assert.deepEqual(v.eventsBetween(far, Date.UTC(2027, 0, 1), Date.UTC(2027, 7, 1)).map(e => new Date(e.at).toISOString()), ['2027-01-05T01:00:00.000Z', '2027-01-12T01:00:00.000Z', '2027-07-01T12:00:00.000Z']);
  const wed = new Date(2026, 11, 30, 1), days = t => { const d = v.daysAsked(t, wed); return [d.from, d.days]; };
  for (const [said, want] of [['나 스케줄 뭐 있어', [0, 7]], ['나 내일 스케줄 뭐 있어', [1, 1]], ['모레 일정', [2, 1]], ['이번 주 일정', [0, 5]], ['다음 주 약속', [5, 7]], ['이번 주말 일정', [3, 2]], ['금요일 일정', [2, 1]], ['다음 주 금요일 일정', [9, 1]], ['1월 3일 일정', [4, 1]], ['3일 일정', [4, 1]], ['오늘 일정', [0, 1]]]) assert.deepEqual(days(said), want, said); }
{ const homes = [{ name: 'A', words: ['런던', 'london'], latitude: 51, longitude: 0 }, { name: 'B', words: ['부산'], latitude: 35, longitude: 129 }], at = (t, from) => v.homeOf(t, homes, from)?.name;
  assert.deepEqual([at('런던 집'), at('부산 우리 집'), at('우리 집', { latitude: 37, longitude: 127 }), at('집', { latitude: 50, longitude: 2 }), at('런던'), at('맛집'), at('부산 맛집'), at('파리 집')], ['A', 'B', 'B', 'A', undefined, undefined, undefined, undefined]); assert.equal(v.homeOf('우리 집', [], null), null); }
for (const [said, place] of [['우리 집 보여 줘', '집'], ['부산 집 보여 줘', '부산 집'], ['런던 집으로 가 줘', '런던 집']]) assert.deepEqual(localCommand(said, false), { type: 'map', open: true, place }, said);
for (const [said, text] of [['메모에 김사장님 전화하기 적어 줘', '김사장님 전화하기'], ['메모에 내일 우유 사기 저장해 줘', '내일 우유 사기'], ['내 친구 이름은 박하늘이야 메모에 저장해 줘', '내 친구 이름은 박하늘이야'], ['내 차는 파란색이야 기록해 줘', '내 차는 파란색이야'], ['박하늘은 커피를 좋아해 이거 기록해 줘', '박하늘은 커피를 좋아해'], ['메모해 줘 금요일에 치과 가기', '금요일에 치과 가기'], ['도로시야 내 차는 파란색이야 이거 저장해 줘', '내 차는 파란색이야'], ['도로시 메모에 이거 저장해 줘 기록해 줘', ''], ['이거 메모에 저장해 줘', ''], ['메모에 이거 저장해줘', ''], ['기록해 줘', ''], ['저장해 줘', '']]) assert.deepEqual(v.memoCommand(said), { type: 'memo', text }, said);
for (const said of ['할 일에 우유 사기 추가해 줘', '메모 보여 줘', '메모장 열어 줘', '기록에서 우유 찾아 줘', '일정에 회의 저장해 줘', '이 파일 저장해 줘', '뭐 기록했어', '오늘 날씨 어때', '메모 버튼 눌러 줘', '내 도시에 부산 추가해 줘', '이거 기억해 줘', '저장했어', '문자 써 줘']) assert.equal(v.memoCommand(said), null, said);
for (const [said, name, time, does] of [['매일 밤 10시에 약 먹기 루틴 만들어줘', '약 먹기', '22:00', 'say'], ['아침 8시 뉴스 루틴 만들어 줘', '뉴스', '08:00', 'news'], ['저녁 7시 반 날씨 읽어 주는 루틴 추가해 줘', '날씨', '19:30', 'weather'], ['루틴 하나 만들어 줘', '', '', 'say'], ['운동하기 루틴 만들어 줘', '운동하기', '', 'say'], ['매일 아침 일곱 시에 브리핑 루틴 만들어 줘', '브리핑', '07:00', 'briefing'], ['매일 오후 3시에 약 먹으라고 알려 줘', '약 먹기', '15:00', 'say'], ['매일 22:00 약 먹기 루틴 만들어 줘', '약 먹기', '22:00', 'say'], ['밤 12시에 자기 루틴 만들어 줘', '자기', '00:00', 'say']]) { const r = v.routineCommand(said); assert.deepEqual([r?.name, r?.time, r?.does], [name, time, does], said); }
for (const said of ['할 일에 루틴 정리 추가해 줘', '메모에 루틴 만들기 저장해 줘', '루틴 뭐 있어', '10분 뒤에 알려 줘', '루틴 보여 줘']) assert.equal(v.routineCommand(said), null, said);
for (const [said, title, time, from] of [['내일 3시에 치과 일정 추가해 줘', '치과', '15:00', 1], ['일정에 오늘 저녁 7시 회식 넣어 줘', '회식', '19:00', 0], ['1월 5일 오전 10시 30분 미팅 일정 등록해 줘', '미팅', '10:30', 6], ['금요일 두 시 친구랑 약속 잡아 줘', '친구랑 약속', '14:00', 2], ['구글 캘린더에 내일 9시 회의 추가해 줘', '회의', '09:00', 1], ['일정 추가해 줘', '', '', 0], ['내일 회의 일정 추가해 줘', '회의', '', 1], ['다음 주 3시 회의 일정 추가해 줘', '회의', '15:00', null], ['15:00 1월 5일 미팅 일정 추가해 줘', '미팅', '15:00', 6]]) { const r = v.eventCommand(said, new Date(2026, 11, 30, 1)); assert.deepEqual([r?.title, r?.time, r?.from], [title, time, from], said); }
for (const said of ['내일 일정 알려 줘', '할 일에 일정 정리 추가해 줘', '메모에 일정 저장해 줘', '버스 스케줄 넣어 줘', '오늘 일정 뭐야', '빨래 추가해 줘']) assert.equal(v.eventCommand(said, new Date()), null, said);
for (const [said, name, on] of [['인공위성 꺼 줘', '위성', false], ['인공위성 다시 켜 줘', '위성', true], ['위성 다 꺼 줘', '위성', false], ['스타 링크 보여 줘', '스타링크', true], ['한국 인공위성 꺼 줘', '한국 위성', false], ['우주 정거장 따라가 줘', '우주정거장', true], ['따라가기 멈춰 줘', '', false]]) assert.deepEqual(v.viewCommand(said), { type: 'sat', name, on }, said);
for (const [said, name, act, value] of [['그리드 꺼 줘', '그리드', 'off'], ['자동 회전 켜 줘', '자동 회전', 'on'], ['오빗 버튼 눌러 줘', '오빗', 'press'], ['카드 진하기 80으로 해 줘', '카드 진하기', 'set', 80], ['불투명도 좀 낮춰 줘', '불투명도', 'down'], ['도시 찾기에 파리 입력해 줘', '도시 찾기', 'fill', '파리'], ['말할 때 색을 보라색으로 바꿔 줘', '말할 때', 'color', '보라'], ['저장', '저장', 'press']]) { const w = v.controlWish(said); assert.deepEqual([w.name, w.act, w.value], [name, act, value], said); }
for (const [said, who, day] of [['내 사주 봐 줘', '', null], ['와이프 사주 봐 줘', '와이프', null], ['오늘 운세 어때', '', 0], ['와이프 오늘 운세 알려 줘', '와이프', 0], ['내일 운세 봐 줘', '', 1], ['사주 풀이해 줘', '', null]]) { const c = v.sajuCommand(said); assert.deepEqual([c?.type, c?.who, c?.day], ['saju', who, day], said); }
for (const said of ['우유 사주세요', '사주 페이지 열어 줘', '사주가 뭐야', '우유 사 줘', '엄마가 사주신 옷']) assert.equal(v.sajuCommand(said), null, said);
assert.deepEqual(v.sajuCommand('1990년 3월 2일 저녁 7시 남자 사주 봐 줘').birth, { date: '1990-03-02', time: '19:00', sex: 'male', lunar: false });
{ const l = ['2026-12-30 01:00 메모: 내 와이프 생일은 1991년 02월 03일 마스터 생일은 1990년 4월 5일이야', '2026-12-30 01:01 메모: 내 여동생의 남편 이름은 홍길동이고 1988년 6월 7일 생이야']; assert.deepEqual(['와이프', '아내', '', '여동생 남편', '남편', '엄마'].map(w => v.birthOf(w, l)?.date), ['1991-02-03', '1991-02-03', '1990-04-05', '1988-06-07', '1988-06-07', undefined]); }
for (const [said, who] of [['우리 아빠한테 수고한다고 화이팅 하라고 얘기해 줘', '우리 아빠'], ['아빠한테 힘내라고 대신 말해 줘', '아빠'], ['와이프한테 사랑한다고 전해 줘', '와이프'], ['친구한테 인사해 줘', '친구'], ['엄마께 감사하다고 말씀드려 줘', '엄마'], ['나한테 말해 줘', ''], ['아빠한테 문자 보내 줘', ''], ['내일 날씨 말해 줘', ''], ['뮤즈한테 얘기해 줘', '']]) assert.equal(v.speakTo(said), who, said);
for (const [said, symbol] of [['인텔 주식 보여 줘', 'NASDAQ:INTC'], ['오늘 인텔 주식 차트 보여 줘', 'NASDAQ:INTC'], ['애플 주식 보여 줘', 'NASDAQ:AAPL'], ['코카콜라 주가 알려 줘', 'NYSE:KO'], ['인텔 주식 보여 달라고', 'NASDAQ:INTC']]) assert.equal(v.viewCommand(said)?.symbol, symbol, said);
assert.equal(v.actionOf('ACTION stock 인텔').symbol, 'NASDAQ:INTC'); assert.equal(v.actionOf('ACTION stock 한화에어로스페이스').korean, '한화에어로스페이스'); assert.equal(v.viewCommand('삼성전자 주식 보여 줘').korean, '삼성전자');
for (const [said, rest] of [['메모에', '저장해 줘'], ['메모에 우유 두 개', '저장해 줘'], ['할 일에 빨래하기', '추가해 줘'], ['할일에', '추가해 줘'], ['아침 8시 약 먹기 루틴', '만들어 줘'], ['메모에 우유 저장해 줘', ''], ['할 일에 뭐 있어', ''], ['할 일에 빨래 추가해 줘', ''], ['메모에 있는 거 보여 줘', ''], ['오늘 날씨 어때', ''], ['메모장 열어 줘', '']]) assert.equal(v.unfinished(said), rest, said);
assert.deepEqual(v.actionOf('ACTION unclear'), { type: 'unclear' }); assert.deepEqual(v.actionOf('ACTION stock 주식'), { type: 'view', view: 'stock' }); assert.equal(v.actionOf('ACTION stock 한화에어로스페이스').korean, '한화에어로스페이스');
assert.equal(v.misheard('아니 해물탕이 아니라 해밀턴', '아니 토론토에서 해물탕 가는 버스 다음 스케줄이 뭐냐고'), '아니 토론토에서 해밀턴 가는 버스 다음 스케줄이 뭐냐고'); assert.equal(v.misheard('그게 아니라 버스', '지도 열어 줘'), null); assert.equal(v.misheard('부산이 아니라 대구라고', '부산 날씨 어때'), '대구 날씨 어때');
assert.deepEqual(v.actionOf('ACTION near 맛집 토론토'), { type: 'spots', kind: '맛집', place: '토론토', text: '맛집 토론토' });
assert.deepEqual(v.viewCommand('야 can you open the brain page'), { type: 'view', view: 'brain' });
assert.deepEqual(v.actionOf('ACTION news 오늘의 한국 뉴스'), { type: 'news', topic: '' });
assert(v.isFiller('please') && !v.isFiller('please open the map'));
assert.deepEqual(v.actionOf('ACTION view brain'), { type: 'view', view: 'brain' });
assert.deepEqual(v.actionOf('ACTION news 경제\n(x)'), { type: 'news', topic: '경제' });
assert.deepEqual(v.actionOf('ACTION timer 10'), { type: 'timer', seconds: 600, label: '' });
assert.deepEqual(v.actionOf('I will use the map action.ACTION map Toronto'), { type: 'map', open: true, place: 'Toronto' });
for (const bad of ['Sure, I can help.', 'ACTION open evil.com', 'ACTION view constructor', 'ACTION delete all', 'ACTION timer soon']) assert.equal(v.actionOf(bad), null, bad);
for (const said of ['지금 몇 시야', '오늘 날씨 알려줘', '10분 타이머 맞춰 줘', '10분 뒤에 회의라고 알려 줘', '유튜브 열어 줘', '지메일 열어 줘', '유튜브에서 회의 영상 찾아 줘', '구글에서 회의 검색해 줘', '할 일에 메일 답장 추가해 줘', '일정 보여 줘', '회의는 세 시라고 기억해 줘', '2 더하기 3은 뭐야']) assert(!goes(said), 'stays here: ' + said);
const asked = [JSON.stringify({ id: 'a1', status: 'waiting', request: '메일' }), JSON.stringify({ id: 'a2', status: 'waiting', request: '일정' })];
assert.equal(v.findAnswer({ waiting: asked, answers: ['{"id":"other","answer":"x"}', '{"id":"a2","ans'] }), null, 'other numbers and half files wait');
assert.deepEqual(v.findAnswer({ waiting: asked, answers: ['{"id":"a2","answer":" 두 개예요. "}'] }), { id: 'a2', time: '', request: '일정', answer: '두 개예요.' });
for (const [said, text] of [['뮤즈한테 내일 일정 물어봐', '내일 일정'], ['내일 부산 날씨 뮤즈한테 물어봐 줘', '내일 부산 날씨'], ['뮤즈야 안녕', '안녕'], ['ask muse to check my mail', 'check my mail'], ['뮤즈한테 숙소 찾아보라고 시켜줘', '숙소 찾아보라고']]) assert.deepEqual(v.museRequest(said), { text }, said);
assert.deepEqual(v.museRequest('이거 뮤즈한테 시켜줘'), { text: '', refers: true });
for (const said of ['뮤즈한테 시켜줘', '뮤즈한테 뭐 물어봐', '뮤즈 연결해 줘']) assert.deepEqual(v.museRequest(said), { text: '', refers: false }, said);
for (const said of ['어제 뮤즈 영화 봤어', '오늘 날씨 알려줘']) assert.equal(v.museRequest(said), null, said);
for (const [said, name, on] of [['스타링크 보여줘', '스타링크', true], ['스타링크 꺼 줘', '스타링크', false], ['스타링크 안 보이게 해줘', '스타링크', false], ['중국 우주정거장 어디 있어', '중국 우주정거장', true], ['위성 다 꺼 줘', '위성', false], ['한국 위성 띄워 줘', '한국 위성', true]]) assert.deepEqual(v.viewCommand(said), { type: 'sat', name, on }, said);
assert.deepEqual(v.actionOf('ACTION weather 오늘'), { type: 'weather', place: '' });
const all = JSON.parse(require('fs').readFileSync(__dirname + '/satellites.json', 'utf8')).map(g => ({ id: g.NORAD_CAT_ID, name: g.OBJECT_NAME })), groupOf = s => v.SATGROUPS.find(g => g.has(s)).id;
assert.equal(v.findSats(all, '톈궁')[0].id, 48274); assert.equal(v.findSats(all, '국제 우주정거장')[0].id, 25544); assert.equal(v.findSats(all, '허블')[0].id, 20580);
assert(v.findSats(all, '아리랑').length >= 2 && v.findSats(all, '무궁화').length >= 2 && v.findSats(all, 'GPS').length > 25 && v.findSats(all, '스타링크').length > 9000); assert.equal(v.findSats(all, 'zzzz').length, 0);
console.log('천리안:', v.findSats(all, '천리안').map(s => s.name).join(', '), '| groups:', JSON.stringify(all.reduce((n, s) => (n[groupOf(s)] = (n[groupOf(s)] || 0) + 1, n), {})), '| korea:', all.filter(s => groupOf(s) === 'korea').map(s => s.name).join(', '));
assert.deepEqual(v.viewCommand('5대호 보여줘'), { type: 'view', view: 'globe', lakes: true });
assert.equal(v.findAnswer({ waiting: [], answers: ['{"id":"a2","answer":"x"}'] }), null);
console.log('screens ok');
new Function([...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n') + '\n' + ['land.js', 'views.js'].map(f => require('fs').readFileSync(__dirname + '/' + f, 'utf8')).join('\n'));
// the rules above are only part of the page: the rest must at least be readable
for (const f of ['views.js', 'voice.html']) { const s = require('fs').readFileSync(__dirname + '/' + f, 'utf8'); for (const code of f.endsWith('.js') ? [s] : [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])) new (require('vm').Script)(code, { filename: f }); }

for (const [said, ...names] of [['아내의 여동생을 뭐라고 불러', '처제'], ['와이프 언니', '처형'], ['여동생 남편은 나한테 뭐야', '매제', '제부'], ['외삼촌의 아들은 나랑 무슨 사이야', '외사촌'], ['엄마 언니의 아들', '이종사촌'], ['아빠 누나의 남편', '고모부'], ['장모님한테 인사해 줘', '장모'], ['누나의 딸', '조카'], ['엄마의 아빠', '외할아버지']]) { const g = kinOf(said); assert.equal(g.length, 1, said); assert.deepEqual(g[0].map(k => k.names[0]), names, said); }
assert.deepEqual(kinOf('이모랑 고모 차이가 뭐야').map(g => g[0].names[0]), ['이모', '고모']); assert.equal(kinOf('엄마 아빠한테 인사해 줘').length, 2);
for (const said of ['이모티콘 보내 줘', '주사위 던져 줘', '동서남북', '형태가 이상해', '공장인데']) assert.deepEqual(kinOf(said), [], said);
for (const k of KIN) for (const w of k.ways) for (const n of w.split(' ')) assert.ok(KIN.some(x => x.names[0] === n), w);
assert.match(recall('매제 이름이 뭐야', ['2026-12-30 01:00 메모: 내 여동생의 남편 이름은 홍길동이야', '2026-12-30 01:01 메모: 고양이 이름은 나비야'])[0], /홍길동/);
assert.equal(v.viewCommand('국제우주 정거장 iss가 어디 있어')?.name, '국제 우주정거장'); assert.equal(v.controlWish('내 조카 이름이 뭐야').bare, true); assert.equal(v.controlWish('전체 삭제 눌러 줘').bare, undefined);
for (const said of ['안녕 도로시 아침에 주식부터 보자', '주식부터 보자', '주식 보자', '주식 페이지 열어 줘']) assert.equal(v.viewCommand(said)?.view, 'stock', said);
for (const said of ['일반지도 켜 줘', '어지도 열어 줄래', '지도 켜 줘']) assert.equal(mapWord(said)?.place, '', said);
