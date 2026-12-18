import { translatedMail, type ProposalLocale } from './localized.ts';

// Both mail parts use the same fixed copy, never applicant-supplied HTML.
const korean = {
  title: '방재실 AI 민원 도우미',
  documentType: '기업 도입 제안서',
  greeting: '안녕하세요. 빅플래너파트너스입니다.',
  introduction: '요청하신 기업 도입 제안서를 PDF로 첨부합니다.',
  guide: '제안서 주요 내용',
  length: '총 7쪽',
  scope: '방문 주차 안내와 냉방 민원 처리 사례',
  pilot: '6주 시범 도입 일정과 현장 교육',
  cost: '초기 구축비와 월 운영비 산정 기준',
  invitation: '도입 상담이나 온라인 시연을 원하시면 이 메일로 회신해 주세요.',
  followUp: '담당자가 연락드리겠습니다.',
  regards: '감사합니다.',
  contact: '도입 및 시연 문의',
};
const font = "font-family:'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',Arial,sans-serif;";

export function proposalEmailFor(locale: ProposalLocale) {
  const ko = locale === 'ko';
  const rtl = locale === 'ar' || locale === 'he';
  const direction = rtl ? 'rtl' : 'ltr';
  const start = rtl ? 'right' : 'left';
  const end = rtl ? 'left' : 'right';
  const {
    title, documentType, greeting, introduction, guide, length, scope, pilot, cost,
    invitation, followUp, regards, contact,
  } = ko ? korean : translatedMail[locale];
  const contents = [
    [ko ? '2–5쪽' : '2–5', scope],
    [ko ? '6쪽' : '6', pilot],
    [ko ? '7쪽' : '7', cost],
  ];
  const signature = ko ? '빅플래너파트너스 드림' : 'Bigplanner Partners';
  const phone = ko ? '02-790-0799' : '+82 2 790 0799';
  const heading = ko ? title + ' ' + documentType : documentType + ' · ' + title;
  const teaser = ko
    ? '신청하신 제안서를 첨부합니다. 민원 처리 사례와 6주 시범 도입 일정, 비용 산정 기준을 확인하실 수 있습니다.'
    : introduction;
  const prose = font + 'font-size:16px;line-height:27px;color:#27394c;' +
    (ko ? 'letter-spacing:-0.25px;word-break:keep-all;' : 'overflow-wrap:anywhere;');

  return {
    subject: (ko ? '[빅플래너파트너스] ' : '[Bigplanner Partners] ') + heading,
    text: [
      greeting, introduction,
      guide + ' (PDF, ' + length + ')\n' + contents.map(row => row.join('  ')).join('\n'),
      invitation + '\n' + followUp, regards + '\n' + signature, contact + '  ' + phone,
    ].join('\n\n'),
    html: `<!doctype html>
<html lang="${locale}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <title>${heading}</title>
  <style>
    @media screen and (max-width:540px){
      .bp-wrap{padding:0!important}
      .bp-pad{padding-left:22px!important;padding-right:22px!important}
      .bp-title{font-size:26px!important;line-height:35px!important}
      .bp-brand{width:162px!important;height:auto!important}
      .bp-main{padding-top:26px!important;padding-bottom:26px!important}
      .bp-contents td{font-size:14px!important;line-height:22px!important}
      .bp-page{width:55px!important}
    }
    @media screen and (max-width:370px){
      .bp-pad{padding-left:16px!important;padding-right:16px!important}
      .bp-brand{width:146px!important}
      .bp-title{font-size:23px!important}
      .bp-page{width:48px!important}
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f2f5f9;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${teaser}</div>
  <table role="presentation" lang="${locale}" dir="${direction}" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f2f5f9">
    <tr><td align="center" class="bp-wrap" style="padding:28px 14px;">
      <!--[if mso]><table role="presentation" width="620" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:620px;background-color:#ffffff;text-align:${start};">
        <tr><td bgcolor="#102942" class="bp-pad" style="padding:22px 40px;background-color:#102942;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td align="${start}" valign="middle" style="${font}color:#ffffff;font-weight:700;">
                <img src="https://bigplanner.co.kr/images/bigplanner-logo.png" alt="BIGPLANNER PARTNERS" width="187" height="22" class="bp-brand" style="display:block;border:0;color:#ffffff;width:187px;height:22px;font-size:13px;">
              </td>
              <td align="${end}" valign="middle" style="${font}font-size:13px;line-height:20px;font-weight:600;color:#d5e5ff;overflow-wrap:anywhere;">${documentType}</td>
            </tr>
          </table>
        </td></tr>
        <tr><td class="bp-pad bp-main" style="padding:36px 40px 32px;">
          <h1 class="bp-title" style="${font}color:#102942;font-size:31px;line-height:42px;letter-spacing:${ko ? '-1.15px' : 'normal'};overflow-wrap:anywhere;font-weight:700;margin:0 0 21px;">${title}</h1>
          <p style="${prose}margin:0;">${greeting}</p>
          <p style="${prose}margin:4px 0 26px;">${introduction}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid #174fa7;">
            <tr>
              <td align="${start}" style="${font}padding:14px 0 10px;color:#102942;font-size:16px;line-height:24px;font-weight:700;">${guide}</td>
              <td align="${end}" style="${font}padding:14px 0 10px;white-space:nowrap;color:#48617c;font-size:13px;line-height:24px;">PDF &nbsp;·&nbsp; ${length}</td>
            </tr>
          </table>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="bp-contents" style="border-bottom:1px solid #cfdbe8;">
            ${contents.map(([page, label]) => `<tr>
              <td width="72" class="bp-page" align="${start}" dir="ltr" valign="top" style="${font}padding:11px 0;border-top:1px solid #e2e9f2;color:#1656bc;font-size:14px;line-height:24px;font-weight:700;white-space:nowrap;">${page}</td>
              <td valign="top" style="${prose}font-size:15px;line-height:24px;padding:11px 0;border-top:1px solid #e2e9f2;">${label}</td>
            </tr>`).join('')}
          </table>
          <p style="${prose}margin:24px 0 18px;">${invitation}<br>${followUp}</p>
          <p style="${prose}margin:0;">${regards}<br><strong style="color:#102942;">${signature}</strong></p>
        </td></tr>
        <tr><td bgcolor="#e8eff9" class="bp-pad" style="${font}background-color:#e8eff9;padding:16px 40px;font-size:14px;line-height:22px;color:#324d6a;">${contact} &nbsp; <a dir="ltr" href="tel:${ko ? phone : '+8227900799'}" style="color:#123f82;font-weight:700;text-decoration:none;white-space:nowrap;">${phone}</a></td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`,
  };
}

export const proposalEmail = proposalEmailFor('ko');
