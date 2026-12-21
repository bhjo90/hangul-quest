'use strict';
/* 도트 아바타. avatar/px 안의 조각 그림(가로세로 221칸, 투명 PNG)을 정해진 순서로 포개 그린다.
   조각은 모두 같은 몸에 맞춰 만든 것이라 어떤 조합으로 겹쳐도 자리가 맞는다. 그림 만드는 법은 tools/avatar_gen.py, avatar_cut.py. */
const AV = (function () {
  const N = 221, DIR = 'avatar/px/';
  /* 꾸미는 자리: [열쇠, 태국어, 한국어] */
  const SLOTS = [['hair', 'ทรงผม', '머리'], ['hc', 'สีผม', '머리 색'], ['face', 'สีหน้า', '표정'], ['top', 'เสื้อ', '윗옷'], ['bottom', 'กางเกง กระโปรง', '아래옷'], ['shoes', 'รองเท้า', '신발'],
    ['hat', 'หมวก', '모자'], ['acc', 'เครื่องประดับ', '장신구'], ['back', 'ปีก หาง', '날개'], ['hand', 'ของในมือ', '손에 든 것'], ['pet', 'สัตว์เลี้ยง', '펫'], ['bg', 'ฉากหลัง', '배경']];
  const OPT = { hat: 1, acc: 1, back: 1, hand: 1, pet: 1 };   // 비워 둘 수 있는 자리
  const START = { hair: 'hair_long', hc: 'hc_lav', face: 'face_smile', top: 'top_tee', bottom: 'bottom_jeans', shoes: 'shoes_sneakers', bg: 'bg_none' };
  /* 물건: 이름 = [자리, 태국어, 한국어, 값, 덧붙임]. 값 0은 처음부터 가진 것.
     덧붙임 need: 골드로 못 사고 조건을 채우면 받는 것. full: 한 벌 옷(아래옷을 가린다). */
  const I = {
    hair_long: ['hair', 'ผมยาวตรง', '긴 생머리', 0], hair_bob: ['hair', 'ผมบ๊อบ', '단발', 0], hair_pony: ['hair', 'หางม้า', '포니테일', 200], hair_wavy: ['hair', 'ผมลอน', '웨이브', 200],
    hair_braids: ['hair', 'เปียคู่', '땋은 머리', 300], hair_buns: ['hair', 'ดังโงะคู่', '만두 머리', 300], hair_twin: ['hair', 'ทวินเทล', '양 갈래', 400],
    hc_lav: ['hc', 'ลาเวนเดอร์', '연보라', 0], hc_black: ['hc', 'ดำ', '검정', 0], hc_brown: ['hc', 'น้ำตาล', '갈색', 0], hc_blonde: ['hc', 'บลอนด์', '금발', 150], hc_red: ['hc', 'แดง', '빨강', 150],
    hc_purple: ['hc', 'ม่วงเข้ม', '진보라', 150], hc_pink: ['hc', 'ชมพู', '분홍', 250], hc_blue: ['hc', 'ฟ้า', '하늘색', 250], hc_mint: ['hc', 'มินต์', '민트', 250], hc_silver: ['hc', 'เงิน', '은색', 300],
    face_smile: ['face', 'ยิ้ม', '미소', 0], face_wink: ['face', 'ขยิบตา', '윙크', 150], face_happy: ['face', 'หัวเราะ', '활짝 웃음', 150], face_pout: ['face', 'งอน', '삐짐', 150], face_cool: ['face', 'เท่', '시크', 200], face_star: ['face', 'ตาเป็นประกาย', '반짝 눈', 300],
    top_tee: ['top', 'เสื้อยืดหัวใจ', '하트 티셔츠', 0], top_moon: ['top', 'เสื้อยืดพระจันทร์', '달 티셔츠', 250], top_stripe: ['top', 'เสื้อลายทาง', '줄무늬 티', 250], top_hoodie: ['top', 'ฮู้ดดี้ม่วง', '후드티', 300],
    top_knit: ['top', 'สเวตเตอร์', '스웨터', 300], top_cardigan: ['top', 'คาร์ดิแกน', '카디건', 350], top_varsity: ['top', 'แจ็กเก็ตเบสบอล', '야구 점퍼', 450], top_uniform: ['top', 'ชุดนักเรียนเกาหลี', '교복', 500],
    top_padding: ['top', 'ลองแพดดิ้ง', '롱패딩', 600, { full: 1 }], top_goth: ['top', 'เดรสโกธิค', '고딕 원피스', 1500, { full: 1 }], top_hanbok: ['top', 'ฮันบก', '한복', 0, { full: 1, need: ['words', 300] }],
    bottom_jeans: ['bottom', 'ยีนส์', '청바지', 0], bottom_sweat: ['bottom', 'กางเกงวอร์ม', '트레이닝 바지', 200], bottom_skirt: ['bottom', 'กระโปรงลายสก็อต', '체크 치마', 250], bottom_shorts: ['bottom', 'ขาสั้นดำ', '검은 반바지', 250],
    bottom_cargo: ['bottom', 'คาร์โก้ดำ', '카고 바지', 350], bottom_uniform: ['bottom', 'กระโปรงนักเรียน', '교복 치마', 400], bottom_tutu: ['bottom', 'กระโปรงตูตู', '튀튀 치마', 450],
    shoes_sneakers: ['shoes', 'ผ้าใบขาว', '흰 운동화', 0], shoes_slipper: ['shoes', 'สลิปเปอร์กระต่าย', '토끼 슬리퍼', 200], shoes_hightop: ['shoes', 'ผ้าใบหุ้มข้อ', '하이탑', 250], shoes_loafer: ['shoes', 'โลฟเฟอร์', '로퍼', 300],
    shoes_mary: ['shoes', 'แมรี่เจน', '메리제인', 350], shoes_boots: ['shoes', 'บูทส้นตึก', '통굽 부츠', 400], shoes_kkotsin: ['shoes', 'รองเท้าดอกไม้', '꽃신', 0, { need: ['hg', 14] }],
    hat_ribbon: ['hat', 'โบว์ใหญ่', '리본', 200], hat_beanie: ['hat', 'หมวกไหมพรม', '비니', 250], hat_cap: ['hat', 'หมวกแก๊ป', '야구 모자', 250], hat_beret: ['hat', 'เบเร่ต์', '베레모', 300],
    hat_ears: ['hat', 'ที่คาดผมหูแมว', '고양이 귀', 350], hat_flower: ['hat', 'มงกุฎดอกไม้', '화관', 400], hat_witch: ['hat', 'หมวกแม่มด', '마녀 모자', 500], hat_crown: ['hat', 'มงกุฎ', '왕관', 0, { need: ['streak', 30] }],
    acc_sticker: ['acc', 'สติกเกอร์แก้ม', '볼 스티커', 150], acc_glasses: ['acc', 'แว่นกลม', '동그란 안경', 200], acc_choker: ['acc', 'โชคเกอร์', '초커', 200], acc_scarf: ['acc', 'ผ้าพันคอ', '목도리', 250],
    acc_sunglass: ['acc', 'แว่นหัวใจ', '하트 선글라스', 300], acc_bag: ['acc', 'กระเป๋าสะพาย', '크로스백', 350], acc_headphone: ['acc', 'หูฟัง', '헤드폰', 400],
    back_tail: ['back', 'หางแมว', '고양이 꼬리', 500], back_bat: ['back', 'ปีกค้างคาว', '박쥐 날개', 1200], back_angel: ['back', 'ปีกนางฟ้า', '천사 날개', 2000],
    hand_milk: ['hand', 'นมกล้วย', '바나나 우유', 150], hand_cone: ['hand', 'ไอศกรีม', '아이스크림', 150], hand_boba: ['hand', 'ชานมไข่มุก', '버블티', 200], hand_tteok: ['hand', 'ต็อกบกกี', '떡볶이', 200],
    hand_balloon: ['hand', 'ลูกโป่งหัวใจ', '하트 풍선', 300], hand_stick: ['hand', 'แท่งไฟ', '응원봉', 400],
    pet_cat: ['pet', 'แมวดำ', '고양이', 800], pet_bunny: ['pet', 'กระต่าย', '토끼', 800], pet_puppy: ['pet', 'ลูกหมาจินโด', '진돗개', 1000], pet_ghost: ['pet', 'ผีน้อย', '꼬마 유령', 1200],
    pet_bat: ['pet', 'ค้างคาวน้อย', '아기 박쥐', 1200], pet_tiger: ['pet', 'ลูกเสือ', '아기 호랑이', 0, { need: ['words', 600] }],
    bg_none: ['bg', 'ไม่มีฉาก', '없음', 0], bg_room: ['bg', 'ห้องนอน', '내 방', 300], bg_school: ['bg', 'โรงเรียน', '학교', 500], bg_store: ['bg', 'ร้านสะดวกซื้อ', '편의점', 500],
    bg_cherry: ['bg', 'ถนนดอกซากุระ', '벚꽃 길', 700], bg_river: ['bg', 'แม่น้ำฮัน', '한강', 800], bg_snow: ['bg', 'หมู่บ้านฮันอก', '한옥 마을', 800], bg_stage: ['bg', 'เวทีคอนเสิร์ต', '콘서트 무대', 1000]
  };
  /* 머리 색: 밝기에 따라 [테두리, 그늘, 바탕, 밝은 곳, 반짝임] 다섯 색 사이를 이어 칠한다. 연보라는 원래 그림 그대로다. */
  const HC = {
    hc_black: ['#0d0a14', '#1f1a2b', '#2f2940', '#4a4263', '#8f86ad'], hc_brown: ['#2a1410', '#5a3020', '#7d4a2e', '#a0683f', '#d9a878'], hc_blonde: ['#6b4a10', '#c9952e', '#ecc55a', '#f7df8a', '#fff6c9'],
    hc_red: ['#4d0a14', '#b3202f', '#de3b47', '#f56e6e', '#ffc2b8'], hc_purple: ['#1f0a33', '#4a1a73', '#6a2a9c', '#8f4fc4', '#c9a0ee'], hc_pink: ['#7a1f4d', '#e0559a', '#ff86bd', '#ffb0d5', '#ffe3f1'],
    hc_blue: ['#1c2f73', '#4a78d6', '#78a4f2', '#a9c8ff', '#e6f0ff'], hc_mint: ['#14524f', '#3fb7a6', '#74dcc8', '#a8f0e0', '#e5fff8'], hc_silver: ['#3d3a4d', '#9b98ad', '#c6c4d4', '#e2e1ec', '#ffffff']
  };
  const STOPS = [0.2, 0.52, 0.68, 0.8, 0.93];   // 연보라 원본에서 다섯 색이 놓인 밝기
  const SW = { hc_lav: '#c9a3ea' };              // 머리 색 견본(나머지는 바탕색을 쓴다)
  /* 상점 작은 그림에서 보여 줄 네모: [왼쪽, 위, 한 변] */
  const ZONE = { hair: [38, 0, 146], face: [60, 22, 100], top: [50, 78, 120], bottom: [50, 110, 120], shoes: [66, 158, 90], hat: [50, 0, 120], acc: [56, 30, 110], back: [20, 40, 180], hand: [100, 40, 120], pet: [128, 128, 93], bg: [0, 0, N] };

  const cache = {};
  function img(name) {
    return cache[name] || (cache[name] = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = DIR + name + '.png'; }));
  }
  function blank() { const c = document.createElement('canvas'); c.width = c.height = N; return c; }
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  /* 머리카락을 색칠하고, 몸 앞에 놓인 부분(앞머리, 어깨 앞으로 내려온 머리)과 몸 밖 부분으로 나눈다.
     몸 밖 부분은 옷보다 먼저, 몸 앞 부분은 옷보다 나중에 그려야 땋은 머리가 옷에 가려지지 않는다. */
  function hair(id, hc) {
    const key = id + '|' + hc;
    return cache[key] || (cache[key] = Promise.all([img(id), img('body')]).then(([h, body]) => {
      if (!h || !body) return null;
      const c = blank(), x = c.getContext('2d'); x.drawImage(h, 0, 0);
      const ramp = HC[hc] && HC[hc].map(rgb);
      if (ramp) {
        const d = x.getImageData(0, 0, N, N), p = d.data;
        for (let i = 0; i < p.length; i += 4) {
          if (!p[i + 3]) continue;
          const L = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
          let k = 0; while (k < 3 && L > STOPS[k + 1]) k++;
          const t = Math.min(1, Math.max(0, (L - STOPS[k]) / (STOPS[k + 1] - STOPS[k]))), a = ramp[k], b = ramp[k + 1];
          p[i] = a[0] + (b[0] - a[0]) * t; p[i + 1] = a[1] + (b[1] - a[1]) * t; p[i + 2] = a[2] + (b[2] - a[2]) * t;
        }
        x.putImageData(d, 0, 0);
      }
      const front = blank(), fx = front.getContext('2d'); fx.drawImage(c, 0, 0); fx.globalCompositeOperation = 'destination-in'; fx.drawImage(body, 0, 0);
      const back = blank(), bx = back.getContext('2d'); bx.drawImage(c, 0, 0); bx.globalCompositeOperation = 'destination-out'; bx.drawImage(body, 0, 0);
      return { front, back };
    }));
  }
  function has(eq, s) { return eq[s] && I[eq[s]] && I[eq[s]][0] === s ? eq[s] : null; }
  /* 차림(eq)을 그림판에 그린다. o.face: 표정을 잠깐 바꿔 그림(축하할 때), o.bg === false: 배경 없이. */
  async function draw(cv, eq, o) {
    o = o || {};
    const tok = cv._tok = (cv._tok || 0) + 1;
    const top = has(eq, 'top'), full = top && I[top][4] && I[top][4].full, face = o.face || has(eq, 'face'), bg = o.bg === false ? null : has(eq, 'bg');
    const names = [bg !== 'bg_none' ? bg : null, has(eq, 'back'), 'body', face !== 'face_smile' ? face : null, has(eq, 'shoes'), full ? null : has(eq, 'bottom'), top, has(eq, 'acc'), has(eq, 'hand'), has(eq, 'hat'), has(eq, 'pet')];
    const [ims, hr] = await Promise.all([Promise.all(names.map(n => n ? img(n) : null)), has(eq, 'hair') ? hair(eq.hair, has(eq, 'hc') || 'hc_lav') : null]);
    if (cv._tok !== tok) return;   // 그사이 다른 차림을 그리기 시작했으면 버린다.
    if (cv.width !== N) cv.width = cv.height = N;
    // 캐릭터만 따로 그린 뒤, 한 칸 두께의 밝은 테를 둘러 배경 위에 올린다. 어두운 옷·머리가 배경에 묻히지 않게 한다.
    const ch = document.createElement('canvas'); ch.width = ch.height = N;
    const c = ch.getContext('2d'), put = i => { if (ims[i]) c.drawImage(ims[i], 0, 0); };
    put(1); if (hr) c.drawImage(hr.back, 0, 0);
    for (let i = 2; i <= 6; i++) put(i);
    if (hr) c.drawImage(hr.front, 0, 0);
    for (let i = 7; i <= 10; i++) put(i);
    const rim = document.createElement('canvas'); rim.width = rim.height = N;
    const r = rim.getContext('2d');
    r.drawImage(ch, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#f3eaff'; r.fillRect(0, 0, N, N);
    const x = cv.getContext('2d'); x.clearRect(0, 0, N, N);
    if (ims[0]) { x.drawImage(ims[0], 0, 0); x.fillStyle = 'rgba(27,18,38,.22)'; x.fillRect(0, 0, N, N); }   // 배경은 살짝 눌러 캐릭터가 앞에 서게 한다.
    else { x.fillStyle = 'rgba(15,6,30,.4)'; x.beginPath(); x.ellipse(N / 2, 212, 36, 5, 0, 0, 6.3); x.fill(); }   // 발밑 그림자
    x.globalAlpha = ims[0] ? 0.9 : 0.6;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => x.drawImage(rim, d[0], d[1]));
    x.globalAlpha = 1;
    x.drawImage(ch, 0, 0);
  }
  /* 상점 작은 그림: 그 자리만 크게 잘라, 흐린 몸 위에 물건을 올려 보여 준다. */
  async function thumb(cv, id) {
    const s = I[id][0], z = ZONE[s];
    cv.width = cv.height = z[2];
    const x = cv.getContext('2d'), g = im => { if (im) x.drawImage(im, -z[0], -z[1]); };
    if (s === 'bg') { g(await img(id)); return; }
    const body = await img('body');
    if (s === 'hair') { const h = await hair(id, 'hc_lav'); if (!h) return; x.globalAlpha = 0.45; g(body); x.globalAlpha = 1; g(h.back); g(h.front); return; }
    x.globalAlpha = s === 'face' ? 1 : 0.45; g(body); x.globalAlpha = 1;
    if (id !== 'face_smile') g(await img(id));
  }
  function swatch(id) { return SW[id] || HC[id][2]; }
  return { N, SLOTS, OPT, START, I, draw, thumb, swatch };
})();
