'use strict';
/* 겹쳐 입히는 아바타. viewBox 0 0 240 320, 발은 y=288 근처.
   그리는 순서: 배경 → 뒷머리 → 몸 → 신발 → 아래옷 → 윗옷 → 손 → 얼굴 → 앞머리 → 모자 → 펫.
   선은 모두 가지색(#2b1a3d) 3px, 면은 납작한 색 + 그림자 하나 + 하이라이트 하나. */
const AV = (function () {
  const O = '#2b1a3d', SK = '#ffe2d0', SKS = '#f3c4ae';
  const st = 'stroke="' + O + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  // 팔다리처럼 굵은 선은 테두리 선 위에 색 선을 덧그려 만든다.
  const limb = (d, w, c) => '<path d="' + d + '" fill="none" stroke="' + O + '" stroke-width="' + (w + 6) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const mirror = s => s + '<g transform="translate(240,0) scale(-1,1)">' + s + '</g>';
  const star = (x, y, r, c) => { let p = ''; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return '<path d="' + p + 'Z" fill="' + c + '" ' + st + ' stroke-width="2"/>'; };

  const body =
    mirror(limb('M94 186 L81 224', 14, SK)) + mirror(limb('M108 236 L106 276', 15, SK))
    + '<path d="M94 176 Q120 168 146 176 L150 232 Q120 240 90 232 Z" fill="' + SK + '" ' + st + '/>'
    + mirror('<ellipse cx="57" cy="126" rx="8" ry="10" fill="' + SK + '" ' + st + '/>')
    + '<path d="M120 60 C160 60 184 88 184 124 C184 160 157 180 120 180 C83 180 56 160 56 124 C56 88 80 60 120 60 Z" fill="' + SK + '" ' + st + '/>'
    + '<path d="M66 150 C78 172 100 180 120 180 C140 180 162 172 174 150 C160 166 140 172 120 172 C100 172 80 166 66 150 Z" fill="' + SKS + '"/>';

  const hands = mirror('<circle cx="80" cy="229" r="8.5" fill="' + SK + '" ' + st + '/>');

  const face = '<g class="av-eyes">' + mirror(
    '<ellipse cx="96" cy="130" rx="10.5" ry="14.5" fill="' + O + '"/><ellipse cx="96" cy="133" rx="7.5" ry="10" fill="#7c4dff"/><ellipse cx="96" cy="137" rx="5" ry="5.5" fill="#b79cff"/>'
    + '<circle cx="92" cy="124" r="4" fill="#fff"/><circle cx="100" cy="137" r="2" fill="#fff"/>'
    + '<path d="M84 119 Q94 110 107 117" fill="none" ' + st + ' stroke-width="3.5"/>') + '</g>'
    + mirror('<ellipse cx="78" cy="150" rx="9" ry="5" fill="#ff9ec7" opacity=".75"/>')
    + '<path d="M113 153 Q120 160 127 153" fill="#ff6fb5" ' + st + ' stroke-width="2.5"/>';

  const hairTop = c => '<path d="M70 84 Q96 60 132 62" fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
  const HAIR = {
    long: {
      name: '긴 생머리',
      back: '<path d="M54 112 C38 164 42 216 58 238 C84 248 156 248 182 238 C198 216 202 164 186 112 Z" fill="#2a1b4a" ' + st + '/><path d="M60 200 C62 222 70 236 80 240" fill="none" stroke="#4a3382" stroke-width="4" stroke-linecap="round"/>',
      front: '<path d="M52 132 C46 80 82 46 120 46 C158 46 194 80 188 132 C186 146 182 154 176 158 C178 140 176 120 172 108 L152 112 L148 102 L124 110 L120 100 L96 110 L92 102 L68 108 C64 120 62 140 64 158 C58 154 54 146 52 132 Z" fill="#2a1b4a" ' + st + '/>' + hairTop('#5a3f9a')
    },
    twin: {
      name: '양갈래',
      back: mirror('<path d="M70 92 C30 88 14 140 28 204 C32 226 54 226 56 206 C52 172 60 140 82 118 Z" fill="#b79cff" ' + st + '/><path d="M36 150 C32 176 34 196 40 210" fill="none" stroke="#8b6fe0" stroke-width="4" stroke-linecap="round"/>'),
      front: '<path d="M54 128 C48 80 84 46 120 46 C156 46 192 80 186 128 C182 118 178 112 172 110 C156 108 132 100 120 82 C108 100 84 108 68 110 C62 112 58 118 54 128 Z" fill="#b79cff" ' + st + '/>' + hairTop('#e4d8ff')
        + mirror('<circle cx="66" cy="100" r="8" fill="#ff6fb5" ' + st + '/><circle cx="63" cy="97" r="2.5" fill="#ffd0e6"/>')
    }
  };

  const TOP = {
    uniform: {
      name: '교복',
      svg: mirror(limb('M94 186 L88 204', 18, '#ffffff'))
        + '<path d="M92 176 Q120 168 148 176 L152 230 Q120 238 88 230 Z" fill="#ffffff" ' + st + '/><path d="M140 180 L150 230 Q138 234 128 235 Z" fill="#e6defa"/>'
        + '<path d="M102 173 L120 192 L110 200 L96 178 Z" fill="#b79cff" ' + st + '/><path d="M138 173 L120 192 L130 200 L144 178 Z" fill="#b79cff" ' + st + '/>'
        + '<path d="M120 194 L104 186 L104 204 Z" fill="#ff6fb5" ' + st + '/><path d="M120 194 L136 186 L136 204 Z" fill="#ff6fb5" ' + st + '/><path d="M116 196 L112 216 L120 210 L128 216 L124 196 Z" fill="#ff4f9f" ' + st + '/><circle cx="120" cy="195" r="5" fill="#ff8fc4" ' + st + '/>'
    },
    hoodie: {
      name: '후드티',
      svg: mirror(limb('M92 188 L79 222', 20, '#8b5cf6'))
        + '<path d="M84 178 Q120 166 156 178 L160 242 Q120 252 80 242 Z" fill="#8b5cf6" ' + st + '/><path d="M146 184 L158 242 Q144 247 132 248 Z" fill="#6f3fe0"/>'
        + '<path d="M80 236 Q120 246 160 236 L160 242 Q120 252 80 242 Z" fill="#5b2ea6" ' + st + '/>'
        + '<path d="M102 222 Q120 216 138 222 L140 238 Q120 242 100 238 Z" fill="#7a48ea" ' + st + '/>'
        + '<path d="M94 178 Q120 204 146 178 Q140 168 120 170 Q100 168 94 178 Z" fill="#5b2ea6" ' + st + '/>'
        + '<path d="M112 190 L110 208 M128 190 L130 208" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
        + star(120, 206, 9, '#ffd166')
    },
    hanbok: {
      name: '한복 저고리',
      svg: mirror('<path d="M98 178 C84 182 72 200 68 220 L88 230 C92 214 100 204 108 198 Z" fill="#d9c8ff" ' + st + '/><path d="M68 220 L88 230 L91 221 L72 211 Z" fill="#ff6fb5" ' + st + '/>')
        + '<path d="M90 176 Q120 168 150 176 L153 214 Q120 221 87 214 Z" fill="#ff9ccb" ' + st + '/><path d="M142 180 L152 214 Q140 218 130 219 Z" fill="#f47fb6"/>'
        + '<path d="M132 170 L112 200 L120 206 L142 174 Z" fill="#fff" ' + st + '/>'
        + '<path d="M106 170 L128 204 L137 199 L116 168 Z" fill="#8b5cf6" ' + st + '/><path d="M108 171 L128 201" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'
        + '<path d="M128 202 C142 196 150 204 144 212 C140 216 132 212 128 206 Z" fill="#ff4f9f" ' + st + '/><path d="M127 204 L121 246 L129 244 L133 208 Z" fill="#ff4f9f" ' + st + '/><path d="M131 206 L140 240 L147 236 L138 206 Z" fill="#ff6fb5" ' + st + '/>'
    }
  };

  const BOTTOM = {
    skirt: {
      name: '체크 치마',
      svg: '<path d="M90 222 L150 222 L166 262 Q120 274 74 262 Z" fill="#5b2ea6" ' + st + '/>'
        + '<path d="M83 240 Q120 250 157 240 M79 251 Q120 262 161 251" fill="none" stroke="#b79cff" stroke-width="2.5"/>'
        + '<path d="M104 223 L96 268 M120 223 L120 271 M136 223 L144 268" fill="none" stroke="#2b1a3d" stroke-width="2" opacity=".55"/>'
        + '<path d="M112 223 L108 270 M128 223 L132 270" fill="none" stroke="#ff6fb5" stroke-width="2"/>'
        + '<path d="M88 220 L152 220 L152 228 L88 228 Z" fill="#2b1d3f" ' + st + '/>'
    },
    jeans: {
      name: '청바지',
      svg: mirror(limb('M107 238 L105 270', 19, '#46539e'))
        + '<path d="M88 222 L152 222 L154 244 Q120 252 86 244 Z" fill="#46539e" ' + st + '/><path d="M120 226 L120 246" fill="none" ' + st + ' stroke-width="2.5"/>'
        + mirror('<path d="M94 266 L116 268" fill="none" stroke="#8f9be0" stroke-width="3" stroke-linecap="round"/>')
        + '<path d="M88 220 L152 220 L152 227 L88 227 Z" fill="#35407e" ' + st + '/>'
    }
  };

  const SHOES = {
    sneakers: {
      name: '운동화',
      svg: mirror('<path d="M88 286 C86 274 94 268 106 268 C116 268 120 276 120 286 L120 290 L88 290 Z" fill="#fff" ' + st + '/><path d="M86 286 L122 286 L122 293 Q104 296 86 293 Z" fill="#8b5cf6" ' + st + '/><path d="M96 276 L108 276" fill="none" stroke="#ff6fb5" stroke-width="3" stroke-linecap="round"/>')
    }
  };

  const HAT = {
    beanie: {
      name: '비니',
      svg: '<path d="M56 106 C52 62 88 40 120 40 C152 40 188 62 184 106 Q120 90 56 106 Z" fill="#1b1226" ' + st + '/><path d="M74 66 Q96 50 124 50" fill="none" stroke="#4b3470" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M54 102 Q120 84 186 102 L186 120 Q120 102 54 120 Z" fill="#3a2756" ' + st + '/>'
        + '<circle cx="154" cy="104" r="9" fill="#ffd166" ' + st + ' stroke-width="2.5"/><circle cx="158" cy="101" r="7" fill="#3a2756"/>'
    }
  };

  const PET = {
    cat: {
      name: '까만 고양이',
      svg: '<path d="M208 288 C226 286 228 266 216 262" fill="none" ' + st + ' stroke-width="9"/><path d="M208 288 C226 286 228 266 216 262" fill="none" stroke="#1b1226" stroke-width="4" stroke-linecap="round"/>'
        + '<ellipse cx="198" cy="278" rx="17" ry="14" fill="#1b1226" ' + st + '/>'
        + '<path d="M184 250 L182 232 L196 242 Z" fill="#1b1226" ' + st + '/><path d="M212 250 L214 232 L200 242 Z" fill="#1b1226" ' + st + '/>'
        + '<ellipse cx="198" cy="256" rx="16" ry="14" fill="#1b1226" ' + st + '/>'
        + '<ellipse cx="191" cy="255" rx="3.2" ry="4.5" fill="#ffd166"/><ellipse cx="205" cy="255" rx="3.2" ry="4.5" fill="#ffd166"/><ellipse cx="191" cy="255" rx="1.1" ry="3.6" fill="#1b1226"/><ellipse cx="205" cy="255" rx="1.1" ry="3.6" fill="#1b1226"/>'
        + '<path d="M196 261 L200 261 L198 263.5 Z" fill="#ff9ec7"/>'
        + '<path d="M198 269 L186 263 L186 275 Z" fill="#ff6fb5" ' + st + ' stroke-width="2"/><path d="M198 269 L210 263 L210 275 Z" fill="#ff6fb5" ' + st + ' stroke-width="2"/><circle cx="198" cy="269" r="3.2" fill="#ff9ec7" ' + st + ' stroke-width="2"/>'
    }
  };

  const petal = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="4" ry="2.4" fill="#ffc2dd" transform="rotate(' + r + ' ' + x + ' ' + y + ')"/>';
  const blossom = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
  const BG = {
    cherry: {
      name: '벚꽃 길',
      svg: '<defs><linearGradient id="bgC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a8a"/><stop offset=".55" stop-color="#c065c8"/><stop offset="1" stop-color="#ffb3d1"/></linearGradient></defs>'
        + '<rect width="240" height="320" fill="url(#bgC)"/><circle cx="190" cy="56" r="22" fill="#fff3c4" opacity=".9"/>'
        + '<path d="M0 232 Q60 204 120 226 T240 214 V320 H0 Z" fill="#8e4fb0" opacity=".7"/>'
        + '<path d="M0 262 H240 V320 H0 Z" fill="#6a3d8f"/><path d="M0 262 H240" stroke="#ffd0e6" stroke-width="3" opacity=".6"/><path d="M20 292 H60 M100 300 H150 M190 290 H226" stroke="#8a5bb5" stroke-width="4" stroke-linecap="round"/>'
        + '<path d="M22 270 C24 220 18 170 30 120" fill="none" stroke="#3a1f5c" stroke-width="10" stroke-linecap="round"/><path d="M28 170 C44 150 56 140 70 138" fill="none" stroke="#3a1f5c" stroke-width="6" stroke-linecap="round"/>'
        + blossom(30, 104, 34, '#ff9ccb') + blossom(64, 122, 26, '#ffb7da') + blossom(8, 138, 24, '#ffb7da') + blossom(46, 80, 22, '#ffc9e3') + blossom(84, 100, 16, '#ff9ccb')
        + blossom(226, 120, 30, '#ff9ccb') + blossom(204, 146, 18, '#ffb7da') + '<path d="M232 270 C230 220 234 180 226 140" fill="none" stroke="#3a1f5c" stroke-width="9" stroke-linecap="round"/>'
        + petal(96, 60, 20) + petal(150, 96, -30) + petal(120, 150, 40) + petal(170, 190, 10) + petal(60, 200, -20) + petal(200, 240, 30) + petal(40, 250, 60) + petal(140, 280, -40)
    },
    store: {
      name: '편의점 앞',
      svg: '<rect width="240" height="320" fill="#1a1436"/>'
        + '<circle cx="30" cy="30" r="1.8" fill="#fff"/><circle cx="90" cy="18" r="1.4" fill="#fff"/><circle cx="150" cy="34" r="1.8" fill="#fff"/><circle cx="206" cy="16" r="1.4" fill="#fff"/><circle cx="222" cy="50" r="1.6" fill="#fff"/><circle cx="60" cy="52" r="1.2" fill="#fff"/>'
        + '<rect x="12" y="66" width="216" height="196" rx="6" fill="#2d2350" ' + st + '/>'
        + '<rect x="12" y="66" width="216" height="34" rx="6" fill="#8b5cf6" ' + st + '/><path d="M12 84 H228" stroke="#ff6fb5" stroke-width="6"/><path d="M12 92 H228" stroke="#fff" stroke-width="3"/>'
        + '<rect x="96" y="72" width="48" height="10" rx="5" fill="#fff"/>'
        + '<rect x="24" y="112" width="120" height="110" rx="4" fill="#fff0b8" ' + st + '/><path d="M84 112 V222 M24 150 H144 M24 186 H144" stroke="#e0b860" stroke-width="3"/>'
        + '<rect x="32" y="124" width="12" height="22" rx="2" fill="#ff6fb5"/><rect x="48" y="128" width="12" height="18" rx="2" fill="#8b5cf6"/><rect x="64" y="122" width="12" height="24" rx="2" fill="#5fe3a1"/><rect x="92" y="126" width="12" height="20" rx="2" fill="#5fb8ff"/><rect x="108" y="124" width="12" height="22" rx="2" fill="#ff6fb5"/><rect x="124" y="130" width="12" height="16" rx="2" fill="#ffd166"/>'
        + '<rect x="34" y="162" width="16" height="20" rx="2" fill="#5fb8ff"/><rect x="56" y="160" width="14" height="22" rx="2" fill="#ffd166"/><rect x="96" y="164" width="14" height="18" rx="2" fill="#8b5cf6"/><rect x="116" y="160" width="16" height="22" rx="2" fill="#5fe3a1"/>'
        + '<rect x="158" y="112" width="58" height="150" rx="4" fill="#ffe9a0" ' + st + '/><path d="M187 112 V262" ' + st + '/><rect x="178" y="180" width="5" height="18" rx="2" fill="#2b1a3d"/><rect x="191" y="180" width="5" height="18" rx="2" fill="#2b1a3d"/>'
        + '<path d="M0 262 H240 V320 H0 Z" fill="#3a2c63"/><path d="M0 262 H240" ' + st + '/><path d="M12 262 L-8 320 H248 L228 262 Z" fill="#fff0b8" opacity=".16"/>'
    }
  };

  const CAT = { bg: BG, hair: HAIR, top: TOP, bottom: BOTTOM, shoes: SHOES, hat: HAT, pet: PET };
  function render(s) {
    const h = HAIR[s.hair], g = (cat, id) => id && cat[id] ? cat[id].svg : '';
    return '<svg class="av" viewBox="0 0 240 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="avatar">'
      + '<defs><clipPath id="avClip"><rect width="240" height="320" rx="22"/></clipPath></defs><g clip-path="url(#avClip)">'
      + g(BG, s.bg) + '<ellipse cx="120" cy="292" rx="52" ry="7" fill="#1b1226" opacity=".3"/>'
      + '<g class="av-body">' + (h ? h.back : '') + body + g(SHOES, s.shoes) + g(BOTTOM, s.bottom) + g(TOP, s.top) + hands + face + (h ? h.front : '') + g(HAT, s.hat) + '</g>'
      + g(PET, s.pet) + '</g></svg>';
  }
  return { CAT, render };
})();
