// 폰과 Apps Script가 같은 규칙으로, 관리자가 확인한 이전 기기의 학습 기록을 한 번만 합친다.
// 날짜가 겹치거나 상점·칭찬·관문 내역이 있는 경우에는 먼저 별도로 정산해야 한다.
function mergeStudyHistory(state, history) {
  if (!history || !history.id || state.historyId === history.id) return false;
  if (history.target !== state.dev || !history.days || !history.w) return false;
  const dates = Object.keys(history.days);
  if (!dates.length || dates.some(k => state.days[k] || state.ch[k])) return false;

  for (const k of dates) {
    const d = history.days[k];
    state.days[k] = d;
    if (history.ch[k] != null) state.ch[k] = history.ch[k];
    // 이전 날짜의 일별 행은 시트에서 이미 옮겼다. 당시의 누적값과 수신 시각을 보존한다.
    state.syn[k] = [Math.floor(d.s / 60), d.nw, d.rv, d.sp].join('|');
  }
  for (const k of Object.keys(history.minSeconds || {})) {
    if (state.days[k]) state.days[k].s = Math.max(state.days[k].s, history.minSeconds[k]);
  }
  for (const id of Object.keys(history.w)) {
    const [level, due, errors] = history.w[id], now = state.w[id];
    state.w[id] = now ? [Math.max(now[0], level), Math.max(now[1], due), now[2] + errors] : [level, due, errors];
  }
  state.hg = Math.max(state.hg, history.hg);
  state.sn = Math.max(state.sn, history.sn);
  const best = history.best;
  if (best.match && (!state.best.match || best.match < state.best.match)) state.best.match = best.match;
  if (best.combo) state.best.combo = Math.max(state.best.combo || 0, best.combo);
  state.historyId = history.id;
  return true;
}
