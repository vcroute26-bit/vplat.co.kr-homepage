/* 페이지 조립 스크립트
 *
 *   src/partials/{head,header,footer}.html  +  src/pages/<이름>.html
 *        →  /index.html, /service.html, /about.html, /news.html, /price.html, /contact.html
 *
 * 공통 부분(메타·내비·푸터·스크립트)은 src/partials 에만 있고 여기서 6개 페이지에 끼워 넣는다.
 * 루트의 .html 파일은 전부 이 스크립트가 만든 결과물이므로 직접 고치지 말 것.
 *
 *   실행:  node build.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const SITE = 'https://www.vplat.co.kr';

/* 페이지 정의 — 주소, 파일명, 제목과 설명(검색·AI가 읽는 문구) */
const PAGES = [
  {
    id: 'home', out: 'index.html', url: `${SITE}/`,
    title: '주식회사 벤처플랫폼',
    ogTitle: '주식회사 벤처플랫폼 · 공공데이터로 투자와 마케팅 자동화',
    desc: '주식회사 벤처플랫폼 — 공공데이터로 스타트업의 투자와 마케팅을 자동화합니다. 회사명 검색으로 지금 투자 가능한 벤처펀드를 찾고, 투자 준비부터 투자 이후까지 관리합니다.',
  },
  {
    id: 'service', out: 'service.html', url: `${SITE}/service`,
    title: 'VCroute 서비스 — 펀드 추천부터 콜드메일까지 | 주식회사 벤처플랫폼',
    ogTitle: 'VCroute · 우리 회사에 맞는 펀드와 투자자를 찾아드립니다',
    desc: '회사명을 검색하면 단계·분야·지역·투자 여력으로 걸러낸 벤처펀드와 투자자가 맞춤순으로 나옵니다. 투자 준비도 진단, 투자자 관리, 콜드메일 초안, 루트 AI까지 한곳에서.',
  },
  {
    id: 'about', out: 'about.html', url: `${SITE}/about`,
    title: '회사 소개 — 혁신 성장을 돕는 파트너 | 주식회사 벤처플랫폼',
    ogTitle: '주식회사 벤처플랫폼 회사 소개',
    desc: '주식회사 벤처플랫폼의 브랜드, 미션과 비전, 연혁, 조직 문화와 채용을 소개합니다. 공공데이터로 스타트업 투자 인프라를 만듭니다.',
  },
  {
    id: 'news', out: 'news.html', url: `${SITE}/news`,
    title: '뉴스 — 언론 보도와 공지 | 주식회사 벤처플랫폼',
    ogTitle: '주식회사 벤처플랫폼 뉴스',
    desc: '주식회사 벤처플랫폼과 VCroute의 언론 보도와 공지 소식을 모았습니다.',
  },
  {
    id: 'price', out: 'price.html', url: `${SITE}/price`,
    title: '요금제 — Free · Pro · Max | 주식회사 벤처플랫폼',
    ogTitle: 'VCroute 요금제',
    desc: '검색과 1차 추천은 무료입니다. 초개인화 진단과 루트 AI가 필요하면 Pro·Max로, 투자자·기관은 별도 플랜으로 이용하세요.',
  },
  {
    id: 'contact', out: 'contact.html', url: `${SITE}/contact`,
    title: '문의 — 도입 상담과 연락처 | 주식회사 벤처플랫폼',
    ogTitle: '주식회사 벤처플랫폼 문의',
    desc: '서비스 도입과 제휴 문의를 받습니다. venture@vplat.co.kr · 0502-1923-4562',
    /* 화면의 FAQ와 같은 내용을 기계가 읽는 형식으로도 제공한다.
       질문·답변 문구를 바꾸면 src/pages/contact.html 과 여기를 함께 고칠 것 */
    faq: [
      ['무료로 어디까지 쓸 수 있나요?',
       'Free 요금제로 회사명 검색과 1차 펀드 추천을 이용할 수 있습니다. 펀드·투자자 데이터 열람, 공개모집 공고와 결성 소식도 무료로 보실 수 있습니다. 초개인화 진단과 루트 AI는 Pro 이상에서 제공됩니다.'],
      ['펀드 추천은 어떤 기준으로 이뤄지나요?',
       '투자 단계, 투자 분야, 지역, 투자 여력 네 가지를 기준으로 걸러낸 뒤 우리 회사와 맞는 순서로 정렬합니다. 투자 여력은 펀드의 소진율과 투자 가능 잔액, 만기까지 남은 기간을 함께 봅니다.'],
      ['어떤 데이터를 쓰나요?',
       '벤처펀드와 투자자에 관한 공공데이터를 모아서 씁니다. 여기에 회사가 직접 올린 사업계획서·IR 자료·재무 자료를 더해 투자 준비도를 진단하고 추천에 반영합니다.'],
      ['루트 AI는 무엇을 해주나요?',
       'VCroute 안에서 쓰는 투자 담당자 역할의 AI입니다. 우리 회사 데이터 안에서만 답하고, 캡테이블처럼 값을 바꾸는 일은 변경 카드로 먼저 보여준 뒤 사용자가 [적용]을 눌러야 저장합니다.'],
      ['루트 AI가 투자 결정을 대신하나요?',
       '아니요. 루트 AI는 투자 결정이나 법률·세무 자문을 대신하지 않습니다. 스톡옵션·지분 관련 판단도 대신하지 않으며, 투자자 연락과 계약은 창업자가 직접 진행합니다.'],
      ['콜드메일은 어떻게 만들어지나요?',
       '받는 투자사가 운용하는 펀드의 조건에서 매칭 포인트를 뽑아, 회사 프로필과 메일 제목에 담습니다. 티저가 HTML로 본문에 그대로 들어가서 따로 메일을 쓰지 않아도 됩니다.'],
      ['투자자나 기관도 쓸 수 있나요?',
       '네. VC·액셀러레이터·공공기관·대학을 위한 별도 플랜이 있습니다. 투자 검토용 기업 숏리스트, 데모데이 참가 기업 추천, 딜소싱 데이터 연동을 제공합니다. 도입 문의는 venture@vplat.co.kr로 보내주세요.'],
    ],
  },
];

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf-8');

const head   = read('src/partials/head.html');
const header = read('src/partials/header.html');
const footer = read('src/partials/footer.html');

/* 내비에서 지금 보고 있는 페이지에 active 표시.
   <li><a href="..."> 형태만 노린다 — 로고 링크(<div class="logo"><a href="/">)에는 붙지 않게 */
function markActive(nav, url) {
  const href = url === `${SITE}/` ? '/' : url.slice(SITE.length);
  return nav.replace(
    new RegExp(`(<li><a href="${href}")(?=[ >])`, 'g'),
    '$1 class="active"'
  );
}

/* FAQ가 있는 페이지에는 FAQPage 구조화 데이터를 함께 넣는다 */
function faqJsonLd(faq) {
  if (!faq || !faq.length) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
  return '<script type="application/ld+json">\n' +
         JSON.stringify(data, null, 2) + '\n</script>\n';
}

let made = 0;
for (const p of PAGES) {
  const body = read(`src/pages/${p.id}.html`);
  const html =
    head
      .replaceAll('{{TITLE}}', p.title)
      .replaceAll('{{OG_TITLE}}', p.ogTitle)
      .replaceAll('{{DESC}}', p.desc)
      .replaceAll('{{URL}}', p.url)
      .replaceAll('{{EXTRA_HEAD}}', faqJsonLd(p.faq)) +
    '\n' + markActive(header, p.url) +
    '\n\n<main>\n' + body + '\n</main>\n\n' +
    footer;

  fs.writeFileSync(path.join(ROOT, p.out), html);
  console.log(`  ${p.out.padEnd(14)} ${html.split('\n').length}줄  ${p.url}`);
  made++;
}
console.log(`\n${made}개 페이지를 만들었습니다.`);
