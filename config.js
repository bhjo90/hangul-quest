'use strict';
/* 구글 Apps Script 웹 앱 주소. apps-script/Code.gs를 시트에 붙여 배포한 뒤 그 주소를 넣는다.
   비어 있으면 앱은 폰 안에만 기록하고, 칭찬 보내기(praise.html)는 쓸 수 없다. */
const SHEET_LIVE = 'https://script.google.com/macros/s/AKfycbz_Ilu4wJmJCzAr6pWXByu_CvFl4T9wxXEzilmqlNjYULM4DrB_U-Jy0JpB5RP_gYQW/exec';

/* 한국에 들어오는 날. 첫 화면의 남은 날 수와 '입국 전 덤' 계산에 쓴다. */
const GOAL_DATE = '2027-04-01';
/* 관문: [배운 단어 수, 상금(바트)]. 관문 시험을 통과하면 증서가 뜨고, 어른이 praise.html에서 '지급함'으로 표시한다. */
const GATES = [[100, 100], [300, 300], [600, 400], [900, 500], [1200, 600], [1500, 1000]];
/* 입국 전 덤: [입국 날까지 통과한 가장 높은 관문, 덤(바트)]. 위에서부터 먼저 맞는 것 하나만 준다. */
const GATE_BONUS = [[1500, 1000], [1200, 500]];
