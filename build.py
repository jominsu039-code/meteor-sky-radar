# -*- coding: utf-8 -*-
"""유성우 레이더 (Meteor Sky Radar) 정적 사이트 빌더.

실행:  python3 build.py
출력:  이 폴더 루트(index.html, en/, guides/, ads.txt ...)

모든 페이지를 실제 텍스트가 들어간 정적 HTML로 만든다(검색·애드센스 크롤러 대응).
관측 판독기의 계산은 브라우저(assets/astro.js, assets/radar.js)에서 실시간으로 한다.
"""
import json
import os
import re
from datetime import datetime, timezone, timedelta

import data
import content_ko
import content_en

BASE = os.environ.get("BASE_URL", "https://meteor-sky-radar.vercel.app")
ADS_CLIENT = "ca-pub-9322237054308441"
ADS_TXT = "google.com, pub-9322237054308441, DIRECT, f08c47fec0942fa0\n"
ROOT = os.path.dirname(os.path.abspath(__file__))
TODAY = "2026-12-14"
KST = timezone(timedelta(hours=9))

SITE_KO = "유성우 레이더"
SITE_EN = "Meteor Sky Radar"

FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' rx='7' fill='%2314417c'/%3E"
    "%3Cpath d='M23 8.5L13.5 18' stroke='%23ffffff' stroke-width='2' stroke-linecap='round'/%3E"
    "%3Ccircle cx='11.5' cy='20' r='2.2' fill='%23ffffff'/%3E"
    "%3Ccircle cx='25' cy='6.5' r='1.2' fill='%23ffffff' opacity='.75'/%3E%3C/svg%3E"
)

# KO 가이드 slug ↔ EN 가이드 slug (hreflang 교차 링크용)
PAIRS = {
    "geminids-2026": "geminids-in-korea",
    "meteor-watching-basics": "meteor-shower-calendar-2027",
    "meteor-photography-settings": "meteor-photography-settings",
    "dark-sky-spots-korea": "stargazing-near-seoul",
    "bortle-scale": "bortle-scale-explained",
    "weather-for-stargazing": "korea-weather-for-stargazing",
    "moonlight-guide": "moon-phases-and-meteor-showers",
    "milky-way-korea": "milky-way-season-korea",
}
PAIRS_EN = {v: k for k, v in PAIRS.items()}

KO_GUIDES = content_ko.GUIDES
EN_GUIDES = content_en.GUIDES


# --------------------------------------------------------------------- 공통
def head(lang, title, desc, path, script="radar.js", extra="", alternates=None):
    canonical = BASE + path
    site = SITE_KO if lang == "ko" else SITE_EN
    alt_html = ""
    if alternates:
        for hreflang, url in alternates:
            alt_html += f'<link rel="alternate" hreflang="{hreflang}" href="{BASE}{url}">\n'
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#14417c">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">
{alt_html}<meta property="og:type" content="website">
<meta property="og:site_name" content="{site}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="{'ko_KR' if lang == 'ko' else 'en_US'}">
<meta name="twitter:card" content="summary">
<meta name="google-adsense-account" content="{ADS_CLIENT}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADS_CLIENT}" crossorigin="anonymous"></script>
<link rel="stylesheet" href="/assets/style.css">
<link rel="icon" href="{FAVICON}">
{extra}{f'<script src="/assets/{script}" defer></script>' if script else ''}
</head>
<body>
<a class="skip" href="#main">{'본문으로 건너뛰기' if lang == 'ko' else 'Skip to content'}</a>
"""


def notice(lang):
    if lang == "ko":
        return ('<div class="notice"><div class="wrap"><span>기상 <b>Open-Meteo</b> 실시간 · 유성우 <b>IMO 2026/2027</b> 기준</span>'
                '<span>관측 판독은 접속한 브라우저에서 계산됩니다 · 기준일 2026-12-14</span></div></div>')
    return ('<div class="notice"><div class="wrap"><span>Live weather from <b>Open-Meteo</b> · showers from <b>IMO 2026/27</b></span>'
            '<span>Scores are computed in your browser · updated 14 Dec 2026</span></div></div>')


def header(lang, active=""):
    if lang == "ko":
        links = [("/index.html#readout", "관측 판독", "readout"), ("/index.html#showers", "유성우 일정", "showers"),
                 ("/index.html#spots", "어두운 하늘", "spots"), ("/guides/", "가이드", "guides"),
                 ("/about.html", "소개", "about")]
        home, brand = "/index.html", "유성우 레이더<span>Meteor Sky Radar</span>"
        lang_html = '<div class="hdr__lang"><span class="on">KO</span><a href="/en/index.html" hreflang="en" lang="en">EN</a></div>'
    else:
        links = [("/en/index.html#readout", "Sky reader", "readout"), ("/en/index.html#showers", "Calendar", "showers"),
                 ("/en/index.html#spots", "Dark skies", "spots"), ("/en/guides/", "Guides", "guides"),
                 ("/en/about.html", "About", "about")]
        home, brand = "/en/index.html", "Meteor Sky Radar<span>유성우 레이더</span>"
        lang_html = '<div class="hdr__lang"><a href="/index.html" hreflang="ko" lang="ko">KO</a><span class="on">EN</span></div>'
    nav = "".join(
        f'<a href="{u}"{" class=\"is-on\"" if active == k else ""}>{t}</a>' for u, t, k in links
    )
    mark = ("<svg class=\"hdr__mark\" viewBox=\"0 0 24 24\" aria-hidden=\"true\">"
            "<rect width=\"24\" height=\"24\" rx=\"5\" fill=\"#14417c\"/>"
            "<path d=\"M17.5 6.5L10 14\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>"
            "<circle cx=\"8.5\" cy=\"15.5\" r=\"1.7\" fill=\"#fff\"/>"
            "<circle cx=\"18.5\" cy=\"5\" r=\".9\" fill=\"#fff\" opacity=\".7\"/></svg>")
    return f"""<header class="hdr">
  <div class="wrap hdr__in">
    <a class="hdr__brand" href="{home}">{mark}{brand}</a>
    <nav class="hdr__nav" aria-label="{'주요 메뉴' if lang == 'ko' else 'Main menu'}">{nav}</nav>
    {lang_html}
  </div>
</header>
<main id="main">
"""


def footer(lang):
    if lang == "ko":
        links = [("/index.html#readout", "관측 판독"), ("/index.html#showers", "유성우 일정"),
                 ("/index.html#spots", "관측지"), ("/guides/", "가이드"), ("/about.html", "소개"),
                 ("/terms.html", "이용약관"), ("/privacy.html", "개인정보처리방침"),
                 ("/contact.html", "문의"), ("/en/index.html", "English")]
        note = ("유성우 레이더는 공개된 천문·기상 자료를 정리해 관측 판독을 돕는 정보 서비스입니다. "
                "기상 예보는 Open-Meteo, 유성우 수치는 국제유성기구(IMO) 자료를 기준으로 하며, "
                "달·태양 위치와 월출·월몰은 브라우저에서 계산합니다. 예보와 계산값은 참고용이므로 "
                "실제 관측 여부는 현장 조건에 따릅니다. © 2026 유성우 레이더")
        brand = "유성우 레이더<span>Meteor Sky Radar</span>"
    else:
        links = [("/en/index.html#readout", "Sky reader"), ("/en/index.html#showers", "Calendar"),
                 ("/en/index.html#spots", "Sites"), ("/en/guides/", "Guides"), ("/en/about.html", "About"),
                 ("/en/terms.html", "Terms"), ("/en/privacy.html", "Privacy"),
                 ("/en/contact.html", "Contact"), ("/index.html", "한국어")]
        note = ("Meteor Sky Radar summarises public astronomy and weather data to help you plan an observing night. "
                "Weather comes from Open-Meteo; shower data from the International Meteor Organization. "
                "Sun and Moon positions are computed in your browser. Forecasts and scores are guidance only — "
                "the sky decides. © 2026 Meteor Sky Radar")
        brand = "Meteor Sky Radar<span>유성우 레이더</span>"
    linkhtml = "".join(f'<a href="{u}">{t}</a>' for u, t in links)
    return f"""</main>
<footer class="ftr">
  <div class="wrap ftr__in">
    <div class="ftr__brand">{brand}</div>
    <div class="ftr__links">{linkhtml}</div>
    <p class="ftr__note">{note}</p>
  </div>
</footer>
</body>
</html>
"""


def write(rel, html):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(html)


def kst(iso):
    dt = datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(KST)
    return dt


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


# --------------------------------------------------------------------- 본문 블록
def slug(s):
    out_s = re.sub(r"[^0-9a-zA-Z가-힣]+", "-", s).strip("-").lower()
    return out_s[:60] or "s"


def render_blocks(blocks, lang):
    """가이드 본문 블록을 HTML로."""
    html = []
    h2n = 0
    for b in blocks:
        kind = b[0]
        if kind == "h2":
            h2n += 1
            html.append(f'<h2 id="s{h2n}">{esc(b[1])}</h2>')
        elif kind == "h3":
            html.append(f"<h3>{esc(b[1])}</h3>")
        elif kind == "p":
            html.append(f"<p>{b[1]}</p>")
        elif kind == "ul":
            items = "".join(f"<li>{esc(x)}</li>" for x in b[1])
            html.append(f"<ul>{items}</ul>")
        elif kind == "ol":
            items = "".join(f"<li>{esc(x)}</li>" for x in b[1])
            html.append(f"<ol>{items}</ol>")
        elif kind == "steps":
            items = "".join(f"<li>{esc(x)}</li>" for x in b[1])
            html.append(f'<ol class="steps">{items}</ol>')
        elif kind == "quote":
            html.append(f"<blockquote><p>{esc(b[1])}</p></blockquote>")
        elif kind == "callout":
            html.append(f'<div class="callout"><p>{b[1]}</p></div>')
        elif kind == "callout--warn":
            html.append(f'<div class="callout callout--warn"><p>{b[1]}</p></div>')
        elif kind == "table":
            t = b[1]
            cap = f"<caption>{esc(t['caption'])}</caption>" if t.get("caption") else ""
            head_cells = "".join(f"<th>{esc(x)}</th>" for x in t["head"])
            rows = ""
            for r in t["rows"]:
                rows += "<tr>" + "".join(f"<td>{esc(str(c))}</td>" for c in r) + "</tr>"
            html.append(f'<div class="table-wrap"><table>{cap}<thead><tr>{head_cells}</tr></thead>'
                        f"<tbody>{rows}</tbody></table></div>")
        elif kind == "faq":
            items = ""
            for q, a in b[1]:
                items += f"<details><summary>{esc(q)}</summary><p>{a}</p></details>"
            html.append(f'<div class="faq">{items}</div>')
    return "\n".join(html)


def toc_of(blocks):
    out = []
    n = 0
    for b in blocks:
        if b[0] == "h2":
            n += 1
            out.append((f"s{n}", b[1]))
    return out


def faq_jsonld(blocks):
    qa = []
    for b in blocks:
        if b[0] == "faq":
            for q, a in b[1]:
                qa.append({"@type": "Question", "name": q,
                           "acceptedAnswer": {"@type": "Answer", "text": re.sub("<[^>]+>", "", a)}})
    if not qa:
        return ""
    return json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa},
                      ensure_ascii=False)


# --------------------------------------------------------------------- 데이터 JS
def build_data_js():
    showers = []
    for s in data.SHOWERS:
        showers.append({
            "id": s["id"], "code": s["code"],
            "name_ko": s["name_ko"], "name_en": s["name_en"],
            "con_ko": s["con_ko"], "con_en": s["con_en"],
            "active_ko": s["active_ko"], "active_en": s["active_en"],
            "ms": int(datetime.fromisoformat(s["peak"].replace("Z", "+00:00")).timestamp() * 1000),
            "precision": s["precision"], "zhr_ko": s["zhr_ko"], "zhr_en": s["zhr_en"],
            "ra": s["ra"], "dec": s["dec"],
        })
    payload = {
        "showers": showers,
        "milkyway": {"ra": data.MILKYWAY_RA, "dec": data.MILKYWAY_DEC},
    }
    js = "/* 자동 생성 — build.py가 data.py에서 만든다. 직접 고치지 마세요. */\n"
    js += "window.SR_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
    write("assets/data.js", js)


# --------------------------------------------------------------------- 홈
def city_options(lang):
    groups = []
    seen = []
    for c in data.CITIES:
        g = c["group"] if lang == "ko" else c["group_en"]
        if g not in seen:
            seen.append(g)
            groups.append((g, []))
        groups[-1][1].append(c)
    out = ""
    for g, items in groups:
        out += f'<optgroup label="{g}">'
        for c in items:
            name = c["name_ko"] if lang == "ko" else c["name_en"]
            out += (f'<option value="{c["lat"]:.4f},{c["lon"]:.4f}" data-name="{name}">{name}</option>')
        out += "</optgroup>"
    custom = "직접 입력(좌표)" if lang == "ko" else "Coordinates"
    out += f'<option value="custom">{custom}</option>'
    return out


def shower_rows_static(lang):
    rows = ""
    for s in data.SHOWERS:
        dt = kst(s["peak"])
        peak_txt = f'{dt.month}월 {dt.day}일 {dt:%H:%M}' if lang == "ko" else dt.strftime("%d %b %H:%M")
        if s["precision"] == "day":
            peak_txt = f'{dt.month}월 {dt.day}일' if lang == "ko" else dt.strftime("%d %b")
        name = s["name_ko"] if lang == "ko" else s["name_en"]
        con = s["con_ko"] if lang == "ko" else s["con_en"]
        active = s["active_ko"] if lang == "ko" else s["active_en"]
        zhr = s["zhr_ko"] if lang == "ko" else s["zhr_en"]
        rows += (f'<tr><th scope="row"><span class="nowrap">{name}</span>'
                 f'<span class="idx__desc">{con} · {s["code"]}</span></th>'
                 f'<td class="nowrap">{active}</td><td class="nowrap">{peak_txt} KST</td>'
                 f'<td class="n">{zhr}</td><td class="nowrap">—</td><td class="nowrap">—</td></tr>')
    return rows


def spots_rows(lang):
    rows = ""
    for sp in data.SPOTS:
        name = sp["name_ko"] if lang == "ko" else sp["name_en"]
        region = sp["region_ko"] if lang == "ko" else sp["region_en"]
        drive = sp["drive_ko"] if lang == "ko" else sp["drive_en"]
        why = sp["why_ko"] if lang == "ko" else sp["why_en"]
        care = sp["care_ko"] if lang == "ko" else sp["care_en"]
        btn = "이곳으로 판독" if lang == "ko" else "Read this spot"
        alt = sp["alt"] if lang == "ko" else sp["alt"].replace("약 ", "~")
        rows += (f'<tr data-region="{sp["region_ko"].split()[0]}">'
                 f'<th scope="row">{name}<span class="idx__desc">{region}</span></th>'
                 f'<td class="nowrap">{alt}</td><td class="nowrap">{sp["bortle"]}</td>'
                 f'<td class="nowrap">{drive}</td>'
                 f'<td><span class="small">{why}</span><br><span class="small muted">{care}</span></td>'
                 f'<td class="nowrap"><button class="btn btn--ghost btn--sm" type="button" '
                 f'data-use-lat="{sp["lat"]}" data-use-lon="{sp["lon"]}" data-use-name="{name}">{btn}</button></td></tr>')
    return rows


def global_rows(lang):
    rows = ""
    for g in data.GLOBAL_SPOTS:
        name = g["name_ko"] if lang == "ko" else g["name_en"]
        country = g["country_ko"] if lang == "ko" else g["country_en"]
        season = g["season_ko"] if lang == "ko" else g["season_en"]
        note = g["note_ko"] if lang == "ko" else g["note_en"]
        rows += (f'<tr><th scope="row">{name}<span class="idx__desc">{country}</span></th>'
                 f'<td class="nowrap">{g["bortle"]}</td><td class="nowrap">{season}</td>'
                 f'<td><span class="small">{note}</span></td></tr>')
    return rows


def guide_index_items(guides, lang):
    out = ""
    for g in guides:
        base = "" if lang == "ko" else "/en"
        out += (f'<div class="idx__item"><span class="idx__cat">{g["cat"]}</span>'
                f'<a href="{base}/guides/{g["slug"]}.html"><span class="idx__title">{g["title"]}</span>'
                f'<span class="idx__desc">{g["dek"]}</span></a>'
                f'<span class="idx__meta">{g["mins"]}분</span></div>' if lang == "ko" else
                f'<div class="idx__item"><span class="idx__cat">{g["cat"]}</span>'
                f'<a href="{base}/guides/{g["slug"]}.html"><span class="idx__title">{g["title"]}</span>'
                f'<span class="idx__desc">{g["dek"]}</span></a>'
                f'<span class="idx__meta">{g["mins"]} min</span></div>')
    return out


def index_page(lang):
    ko = lang == "ko"
    path = "/index.html" if ko else "/en/index.html"
    alt = [("ko", "/index.html"), ("en", "/en/index.html"), ("x-default", "/index.html")]

    if ko:
        title = "오늘 밤 별똥별 볼 수 있을까 | 유성우·은하수 관측 판독"
        desc = ("관측지를 고르면 구름량·강수·시정·달빛을 실시간으로 읽어 오늘 밤 별똥별과 은하수를 볼 수 있는 "
                "시간대와 등급을 계산합니다. 2026–2027 유성우 일정, 국내 어두운 하늘 관측지 8곳, 촬영 가이드 수록.")
        kicker = "관측 판독 · 2026–2027"
        h1 = "오늘 밤 별똥별, 볼 수 있을까"
        dek = ("관측지를 고르면 지금 이 시간의 구름량·강수확률·시정·달빛을 읽어 오늘 밤 볼 수 있는 시간과 등급을 계산합니다. "
               "쌍둥이자리 유성우 극대는 오늘(12월 14일) 밤 11시, 달이 9시 52분에 지므로 조건이 좋습니다.")
        strip = [("오늘 밤 점수", "—", "계산 중"), ("최적 시간대", "—", "—"), ("구름량 평균", "—", "—"), ("달 조명", "—", "—")]
        tabs = [("#readout", "01 관측 판독"), ("#showers", "02 유성우 일정"), ("#spots", "03 어두운 하늘"), ("#guides", "04 가이드")]
        t1h = "오늘 밤 관측 판독기"
        t1p = "관측지를 고르고 판독하기를 누르면 시간대별 구름·달·시정과 최적 관측 시간이 나옵니다. 좌표를 직접 넣어도 됩니다."
        loc_label, today_label, tomorrow_label = "관측지", "오늘 밤", "내일 밤"
        lat_label, lon_label = "위도", "경도"
        run_label, geo_label = "판독하기", "현재 위치 사용"
        form_note = "입력한 좌표는 서버에 저장하지 않습니다. 기상 조회만 외부 API로 전송됩니다."
        basis_sum = "판독 기준"
        t2h = "2026–2027 유성우 일정과 카운트다운"
        t2p = ("국제유성기구(IMO) 극대 시각·ZHR 기준입니다. 복사점 고도와 달 조명은 선택한 위치·시각으로 계산하며, "
               "표의 시각은 선택한 위치의 현지 시각입니다.")
        t3h = "어두운 하늘 관측지"
        t3p = "이동 시간과 고도, 예상 보틀 등급을 함께 정리했습니다. 행의 버튼을 누르면 그 좌표로 바로 판독합니다."
        t4h = "관측 가이드"
        t4p = "유성우·촬영·기상·은하수까지, 현장에서 바로 쓸 수 있는 내용만 정리했습니다."
        table_head = ["유성우", "활동 기간", "극대", "ZHR", "23시 복사점", "극대 달 조명"]
        spots_head = ["관측지", "고도", "보틀", "이동", "특징·주의", ""]
        spots_note = "고도·보틀 등급은 추정값이고 이동 시간은 서울 강남 기준 대략입니다. 좌표는 기상 조회용 대략 위치입니다."
        global_h = "해외 다크스카이"
        global_p = "여행 중이라면 국제밤하늘보호구역으로 지정된 곳을 찾으면 됩니다."
        global_head = ["관측지", "보틀", "시즌", "특징"]
        chips = [("all", "전체"), ("수도권", "수도권"), ("강원", "강원"), ("충청", "충청"),
                 ("경상", "경상"), ("전라", "전라"), ("제주", "제주")]
        cd_label = "다음 극대"
        count_txt = "8"
    else:
        title = "Can I see meteors tonight? | Meteor shower and Milky Way reader"
        desc = ("Read tonight's sky for your location: cloud, moonlight and visibility, an observing grade and "
                "the best hours. Plus the 2026–27 shower calendar and dark sky sites in Korea.")
        kicker = "SKY READER · 2026–2027"
        h1 = "Can I see meteors tonight?"
        dek = ("Choose a location and the reader pulls live cloud cover, precipitation, visibility and moonlight, "
               "then gives tonight's grade and best hours. The Geminids peak tonight at 23:00 KST and the Moon sets at 21:52.")
        strip = [("Tonight's score", "—", "calculating"), ("Best window", "—", "—"), ("Mean cloud", "—", "—"), ("Moon lit", "—", "—")]
        tabs = [("#readout", "01 Sky reader"), ("#showers", "02 Calendar"), ("#spots", "03 Dark skies"), ("#guides", "04 Guides")]
        t1h = "Tonight's observing reader"
        t1p = "Pick a site, press read, and get hourly cloud, moonlight and visibility with the best window. Coordinates work too."
        loc_label, today_label, tomorrow_label = "Location", "Tonight", "Tomorrow"
        lat_label, lon_label = "Latitude", "Longitude"
        run_label, geo_label = "Read the sky", "Use my location"
        form_note = "Coordinates are never stored on a server; only the weather lookup is sent to the API."
        basis_sum = "How the score works"
        t2h = "Meteor shower calendar 2026–2027"
        t2p = ("Peak times and ZHR from the International Meteor Organization. Radiant altitude and moon "
               "illumination are computed for the selected location; times shown are local to it.")
        t3h = "Dark sky sites"
        t3p = "Drive times, altitude and expected Bortle class. The button on each row loads those coordinates into the reader."
        t4h = "Observing guides"
        t4p = "Showers, photography, weather and the Milky Way — only what is useful in the field."
        table_head = ["Shower", "Active", "Peak", "ZHR", "Radiant at 23:00", "Moon at peak"]
        spots_head = ["Site", "Altitude", "Bortle", "Drive", "Notes", ""]
        spots_note = "Altitude and Bortle are estimates; drive times are from Gangnam, Seoul. Coordinates are approximate, for weather lookup."
        global_h = "Dark skies worldwide"
        global_p = "If you are travelling, look for an International Dark Sky Reserve."
        global_head = ["Site", "Bortle", "Season", "Why"]
        chips = [("all", "All"), ("수도권", "Seoul"), ("강원", "Gangwon"), ("충청", "Chungcheong"),
                 ("경상", "Gyeongsang"), ("전라", "Jeolla"), ("제주", "Jeju")]
        cd_label = "NEXT PEAK"
        count_txt = "8"

    guides = KO_GUIDES if ko else EN_GUIDES
    chips_html = "".join(
        f'<button class="chip" type="button" data-filter="{v}" aria-pressed="{"true" if v == "all" else "false"}">{lbl}</button>'
        for v, lbl in chips)

    jsonld = json.dumps({
        "@context": "https://schema.org", "@type": "WebSite",
        "name": SITE_KO if ko else SITE_EN,
        "url": BASE + path, "inLanguage": lang,
        "description": desc,
    }, ensure_ascii=False)

    html = head(lang, title, desc, path, "radar.js",
                f'<script src="/assets/astro.js" defer></script>\n<script src="/assets/data.js" defer></script>\n'
                f'<script type="application/ld+json">{jsonld}</script>\n', alt)
    html += notice(lang) + header(lang, "")

    html += f"""
<section class="wrap intro">
  <p class="intro__kicker">{kicker}</p>
  <h1>{h1}</h1>
  <p class="intro__dek">{dek}</p>
  <div class="strip" id="strip">
    {"".join(f'<div class="strip__cell"><span class="strip__k">{k}</span><div class="strip__v">{v}</div><span class="strip__s">{s}</span></div>' for k, v, s in strip)}
  </div>
  <nav class="toolbar" aria-label="도구 이동">{''.join(f'<a href="{h}">{t}</a>' for h, t in tabs)}<span class="toolbar__meta">2026-12-14</span></nav>
</section>

<section class="tool" id="readout">
  <div class="wrap">
    <div class="tool__head">
      <h2><span class="n">01</span> {t1h}</h2>
      <p>{t1p}</p>
    </div>
    <div class="tool__grid">
      <form class="form" id="readout-form" onsubmit="return false">
        <div class="field full">
          <label for="loc">{loc_label}</label>
          <select id="loc">{city_options(lang)}</select>
        </div>
        <div class="field field--coord full" id="coord-box">
          <label for="lat">{lat_label} / {lon_label}</label>
          <div class="form" style="gap:10px">
            <input type="number" id="lat" step="0.0001" min="-90" max="90" inputmode="decimal" placeholder="37.5665">
            <input type="number" id="lon" step="0.0001" min="-180" max="180" inputmode="decimal" placeholder="126.9780">
          </div>
        </div>
        <div class="field full">
          <label>{'날짜' if ko else 'Night'}</label>
          <div class="seg">
            <label><input type="radio" name="night" value="0" checked><span>{today_label}</span></label>
            <label><input type="radio" name="night" value="1"><span>{tomorrow_label}</span></label>
          </div>
        </div>
        <div class="form__actions">
          <button class="btn" type="submit" id="run">{run_label}</button>
          <button class="btn btn--ghost" type="button" id="geo">{geo_label}</button>
        </div>
        <p class="form__note">{form_note}</p>
      </form>
      <div>
        <div id="out"><div class="out out--empty">{'기상 데이터를 불러오는 중입니다…' if ko else 'Loading weather data…'}</div></div>
        <div id="hours"></div>
        <details class="mt-2" style="border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;background:var(--bg2)">
          <summary style="cursor:pointer;font-weight:600;font-size:.88rem">{basis_sum}</summary>
          <p class="small muted" style="margin-top:8px">{'구름 70%, 달빛 12%, 강수확률 10%, 시정 8%를 가중해 100점으로 환산하고, 구름이 70%를 넘으면 0.7을 곱합니다. 70점 이상 최적, 45~69점 보통, 44점 이하는 관측 어려움입니다. 달이 지평선 위에 있으면 조명 비율과 고도에 따라 달빛 점수의 75%까지 감점합니다.' if ko else 'Weighted 100-point scale: cloud 70%, moonlight 12%, precipitation 10%, visibility 8%, with a 0.7 multiplier once cloud passes 70%. 70+ excellent, 45–69 fair, 44 or less poor. A Moon above the horizon costs up to 75% of the moonlight weight.'}</p>
        </details>
      </div>
    </div>
  </div>
</section>

<section class="tool tool--grey" id="showers">
  <div class="wrap">
    <div class="tool__head">
      <h2><span class="n">02</span> {t2h}</h2>
      <p>{t2p}</p>
    </div>
    <div id="countdown"></div>
    <div class="table-wrap">
      <table aria-label="{t2h}">
        <thead><tr>{"".join(f"<th>{h}</th>" for h in table_head)}</tr></thead>
        <tbody id="showers-body">{shower_rows_static(lang)}</tbody>
      </table>
    </div>
    <p class="note mt-2">{'출처: IMO 2026/2027 Meteor Shower Calendar. 달 조명·복사점 고도는 이 사이트에서 계산합니다. 극대 시각은 UT 기준이며 표에는 KST로 표시했습니다.' if ko else 'Source: IMO 2026/2027 Meteor Shower Calendar. Moon illumination and radiant altitude are computed on this site. Peak times are given in UT and shown here in KST until a location is chosen.'}</p>
  </div>
</section>

<section class="tool" id="spots">
  <div class="wrap">
    <div class="tool__head">
      <h2><span class="n">03</span> {t3h}</h2>
      <p>{t3p}</p>
    </div>
    <div class="chips" id="spots-filter">{chips_html}<span class="badge" id="spots-count" style="margin-left:6px">{count_txt} {'곳' if ko else 'spots'}</span></div>
    <div class="table-wrap">
      <table aria-label="{t3h}">
        <thead><tr>{"".join(f"<th>{h}</th>" for h in spots_head)}</tr></thead>
        <tbody id="spots-body">{spots_rows(lang)}</tbody>
      </table>
    </div>
    <p class="note mt-2">{spots_note}</p>
    <h3 class="mt-3" style="font-size:1rem">{global_h}</h3>
    <p class="note">{global_p}</p>
    <div class="table-wrap">
      <table aria-label="{global_h}">
        <thead><tr>{"".join(f"<th>{h}</th>" for h in global_head)}</tr></thead>
        <tbody>{global_rows(lang)}</tbody>
      </table>
    </div>
  </div>
</section>

<section class="tool tool--grey" id="guides">
  <div class="wrap">
    <div class="tool__head">
      <h2><span class="n">04</span> {t4h}</h2>
      <p>{t4p}</p>
    </div>
    <div class="idx">{guide_index_items(guides, lang)}</div>
    <p class="mt-3"><a href="{'/guides/' if ko else '/en/guides/'}">{'가이드 전체 보기' if ko else 'All guides'} →</a></p>
  </div>
</section>
"""
    html += footer(lang)
    write(path.lstrip("/"), html)


# --------------------------------------------------------------------- 가이드
def guide_page(g, lang, all_guides):
    ko = lang == "ko"
    base = "" if ko else "/en"
    path = f"{base}/guides/{g['slug']}.html"
    title = f"{g['title']} | {SITE_KO if ko else SITE_EN}"
    desc = g["dek"][:155]
    alt = None
    if ko and g["slug"] in PAIRS:
        alt = [("ko", path), ("en", f"/en/guides/{PAIRS[g['slug']]}.html")]
    elif not ko and g["slug"] in PAIRS_EN:
        alt = [("ko", f"/guides/{PAIRS_EN[g['slug']]}.html"), ("en", path)]

    body = render_blocks(g["body"], lang)
    toc = toc_of(g["body"])
    toc_html = "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t in toc)
    faqld = faq_jsonld(g["body"])
    article_ld = json.dumps({
        "@context": "https://schema.org", "@type": "Article",
        "headline": g["title"], "description": g["dek"],
        "datePublished": g["date"], "dateModified": g["date"],
        "inLanguage": lang,
        "mainEntityOfPage": BASE + path,
        "author": {"@type": "Organization", "name": SITE_KO if ko else SITE_EN},
        "publisher": {"@type": "Organization", "name": SITE_KO if ko else SITE_EN},
    }, ensure_ascii=False)

    extra = f'<script type="application/ld+json">{article_ld}</script>\n'
    if faqld:
        extra += f'<script type="application/ld+json">{faqld}</script>\n'
    html = head(lang, title, desc, path, "", extra, alt)
    html += notice(lang) + header(lang, "guides")

    others = [x for x in all_guides if x["slug"] != g["slug"]][:3]
    related = "".join(
        f'<li><a href="{base}/guides/{x["slug"]}.html">{x["title"]}</a></li>' for x in others
    )
    meta_date = g["date"] if ko else g["date"]
    mins_txt = f'{g["mins"]}분 읽기' if ko else f'{g["mins"]} min read'
    src_txt = ("유성우 수치: IMO 2026/2027 Meteor Shower Calendar · 기상: Open-Meteo · 달·태양 계산: 이 사이트"
               if ko else
               "Shower data: IMO 2026/2027 calendar · Weather: Open-Meteo · Sun and Moon: computed on this site")

    html += f"""
<article class="wrap article">
  <header class="article__head">
    <p class="kicker">{g['cat']} · {meta_date}</p>
    <h1>{g['title']}</h1>
    <p class="dek">{g['dek']}</p>
    <div class="article__meta"><span>{mins_txt}</span><span>{src_txt}</span></div>
  </header>
  <nav class="toc" aria-label="{'목차' if ko else 'Contents'}">
    <strong>{'목차' if ko else 'CONTENTS'}</strong>
    <ol>{toc_html}</ol>
  </nav>
  <div class="prose">
    {body}
  </div>
  <footer class="article__foot">
    <h3>{'이어서 읽기' if ko else 'READ NEXT'}</h3>
    <ul class="related">{related}</ul>
    <p class="mt-3"><a href="{'/guides/' if ko else '/en/guides/'}">{'가이드 전체 목록' if ko else 'All guides'} →</a></p>
    <p class="disclaimer">{'이 글의 수치는 발표된 예보·천문 자료를 기준으로 하며, 실제 관측 결과는 날씨와 장소에 따라 달라집니다. 관측 전에 최신 예보를 다시 확인하세요.' if ko else 'Figures here follow published forecasts and astronomy data. Actual results depend on weather and site; re-check the forecast before you go.'}</p>
  </footer>
</article>
"""
    html += footer(lang)
    write(path.lstrip("/"), html)


def guides_index(lang):
    ko = lang == "ko"
    path = "/guides/index.html" if ko else "/en/guides/index.html"
    alt = [("ko", "/guides/index.html"), ("en", "/en/guides/index.html")]
    guides = KO_GUIDES if ko else EN_GUIDES
    title = f"관측 가이드 8편 | {SITE_KO}" if ko else f"Observing guides | {SITE_EN}"
    desc = ("유성우 관측 준비, 촬영 세팅, 기상 데이터 읽기, 어두운 하늘 관측지, 은하수 시기까지 현장에서 쓰는 "
            "8편의 가이드." if ko else
            "Eight field guides: meteor shower planning, camera settings, reading night weather, dark sky sites in Korea and Milky Way timing.")
    html = head(lang, title, desc, path, "", "", alt)
    html += notice(lang) + header(lang, "guides")
    html += f"""
<section class="wrap" style="padding-top:34px">
  <div class="tool__head">
    <h1 style="font-size:1.6rem">{'관측 가이드' if ko else 'Observing guides'}</h1>
    <p>{'관측 판독기와 함께 쓰면 좋은 글 8편입니다. 각 글은 유성우·촬영·기상·장소 중 한 가지를 끝까지 다룹니다.' if ko else 'Eight guides to use alongside the reader. Each one takes a single subject — showers, photography, weather or sites — and finishes it.'}</p>
  </div>
  <div class="idx">{guide_index_items(guides, lang)}</div>
  <p class="mt-3"><a href="{'/index.html' if ko else '/en/index.html'}">← {'관측 판독기로 돌아가기' if ko else 'Back to the reader'}</a></p>
</section>
"""
    html += footer(lang)
    write(path.lstrip("/"), html)


# --------------------------------------------------------------------- 정적 페이지
ABOUT_KO = """
<p>유성우 레이더는 오늘 밤 별똥별과 은하수를 볼 수 있는지 1분 안에 판단하도록 만든 무료 도구입니다. 관측지를 고르면 그 좌표의 시간대별 구름량·강수확률·시정·기온을 읽어 오고, 달의 위상과 월출·월몰을 계산해 관측 적합도 점수와 최적 시간대를 제시합니다.</p>
<h2>무엇을 계산하나</h2>
<ul>
<li><b>기상</b> — Open-Meteo의 1시간 단위 예보(구름량, 강수확률, 시정, 기온, 이슬점, 바람). API 키가 필요 없는 공개 서비스입니다.</li>
<li><b>달</b> — 태양과 달의 위치를 브라우저에서 직접 계산해 위상, 조명 비율, 월출·월몰 시각, 시간대별 달 고도를 구합니다. 월출·월몰 오차는 보통 2분 이내입니다.</li>
<li><b>유성우</b> — 국제유성기구(IMO)의 2026·2027년 극대 시각과 ZHR을 기준으로 하고, 복사점(적경·적위)의 방위각·고도를 관측지 기준으로 계산합니다.</li>
<li><b>은하수</b> — 우리은하 중심(궁수자리 A*)의 고도를 계산해 그 밤에 중심부가 지평선 위로 얼마나 오르는지 보여 줍니다.</li>
</ul>
<h2>계산하지 않는 것</h2>
<p>기상 예보는 모델 값이라 실제 하늘과 다를 수 있습니다. 점수는 참고 지표이고, 관측 성공은 현장의 구름과 눈의 적응에 달려 있습니다. 이 사이트는 관측 기록을 저장하거나 사용자를 추적하지 않습니다.</p>
<h2>자료 출처</h2>
<ul>
<li>International Meteor Organization, <i>2026 Meteor Shower Calendar</i>, <i>2027 Meteor Shower Calendar</i></li>
<li>Open-Meteo (open-meteo.com) — 기상 예보</li>
<li>천문 계산: Meeus, <i>Astronomical Algorithms</i>의 저정밀 태양·달 위치식</li>
</ul>
<h2>운영</h2>
<p>유성우 레이더는 하오딘(사업자등록번호 567-41-01368)이 운영하는 정보 서비스입니다. 문의는 <a href="/contact.html">문의 페이지</a>를 이용해 주세요.</p>
"""

ABOUT_EN = """
<p>Meteor Sky Radar answers one question in under a minute: is tonight worth going out? Pick a location and it reads hourly cloud cover, precipitation, visibility and temperature, computes the Moon's phase and rise/set times, and returns an observing score with the best window.</p>
<h2>What it computes</h2>
<ul>
<li><b>Weather</b> — hourly Open-Meteo forecasts (cloud, precipitation probability, visibility, temperature, dew point, wind). No API key, no account.</li>
<li><b>Moon</b> — Sun and Moon positions are computed in your browser to give phase, illumination, moonrise, moonset and hourly altitude. Rise and set are typically within two minutes.</li>
<li><b>Showers</b> — peak times and ZHR from the International Meteor Organization's 2026 and 2027 calendars, with the radiant's azimuth and altitude for your location.</li>
<li><b>Milky Way</b> — altitude of the galactic centre (Sagittarius A*), so you can see how high the core climbs on a given night.</li>
</ul>
<h2>What it does not do</h2>
<p>Forecasts are model output and can be wrong. The score is guidance; clear sky and dark-adapted eyes decide the rest. The site stores no observing history and does not track you.</p>
<h2>Sources</h2>
<ul>
<li>International Meteor Organization, <i>2026 Meteor Shower Calendar</i> and <i>2027 Meteor Shower Calendar</i></li>
<li>Open-Meteo (open-meteo.com) for forecasts</li>
<li>Astronomy: low-precision Sun and Moon formulae from Meeus, <i>Astronomical Algorithms</i></li>
</ul>
<h2>Operator</h2>
<p>Meteor Sky Radar is an information service operated by HAODIN (business registration 567-41-01368, Korea). Use the <a href="/en/contact.html">contact page</a> for enquiries.</p>
"""

TERMS_KO = """
<h2>1. 서비스 내용</h2>
<p>유성우 레이더(이하 "서비스")는 공개된 천문·기상 자료를 정리해 관측 적합도, 유성우 일정, 관측지 정보를 제공하는 무료 정보 서비스입니다. 회원 가입이나 결제가 없습니다.</p>
<h2>2. 정보의 성격</h2>
<p>서비스가 제공하는 점수·예보·시각은 모두 참고용 추정값입니다. 기상 예보는 모델 계산 결과이며 실제 하늘과 다를 수 있고, 천문 계산값도 관측 장비와 대기 조건에 따라 차이가 납니다. 서비스는 관측 결과나 안전에 대해 보증하지 않습니다.</p>
<h2>3. 이용자의 책임</h2>
<p>야간 산간·해안 관측에는 안전 위험이 따릅니다. 기상특보, 도로 통제, 출입 제한을 확인하고, 국립공원·휴양림 등 출입 규칙을 지켜 주세요. 미성년자는 보호자와 함께 이용해 주세요.</p>
<h2>4. 금지 행위</h2>
<ul>
<li>서비스의 자동 대량 요청으로 정상 운영을 방해하는 행위</li>
<li>서비스 내용을 무단으로 복제해 유료로 판매하는 행위</li>
<li>타인의 관측을 방해하는 방식으로 서비스 정보를 악용하는 행위</li>
</ul>
<h2>5. 광고</h2>
<p>서비스는 Google AdSense 광고를 게재할 수 있습니다. 광고 수익은 서비스 운영에 사용됩니다. 광고 쿠키에 대한 내용은 <a href="/privacy.html">개인정보처리방침</a>에 안내합니다.</p>
<h2>6. 책임의 한계</h2>
<p>서비스 이용으로 발생한 관측 실패, 이동 중 사고, 장비 손상 등에 대해 운영자는 법이 허용하는 범위에서 책임을 지지 않습니다.</p>
<h2>7. 변경</h2>
<p>서비스 내용과 이 약관은 예고 없이 바뀔 수 있습니다. 중요한 변경은 이 페이지에 반영합니다.</p>
<p class="src">시행일: 2026-12-14</p>
"""

TERMS_EN = """
<h2>1. What the service is</h2>
<p>Meteor Sky Radar ("the service") is a free information service that summarises public astronomy and weather data to help plan an observing night. There is no account and no payment.</p>
<h2>2. Nature of the information</h2>
<p>Scores, forecasts and times are estimates for guidance only. Weather is model output and may differ from the sky above you; computed astronomy values vary with equipment and atmospheric conditions. The service makes no guarantee about observing results or safety.</p>
<h2>3. Your responsibility</h2>
<p>Night-time observing in mountains or on coasts carries risk. Check weather warnings, road closures and access rules, and follow the rules of national parks and recreation forests. Minors should be accompanied.</p>
<h2>4. Prohibited use</h2>
<ul>
<li>Automated bulk requests that disrupt normal operation</li>
<li>Copying the content for paid resale</li>
<li>Using the information in ways that disturb other observers</li>
</ul>
<h2>5. Advertising</h2>
<p>The service may display Google AdSense advertising, which funds its operation. See the <a href="/en/privacy.html">privacy policy</a> for cookies.</p>
<h2>6. Limitation of liability</h2>
<p>To the extent permitted by law, the operator is not liable for failed observing trips, accidents while travelling, or damaged equipment.</p>
<h2>7. Changes</h2>
<p>The service and these terms may change without notice. Material changes appear on this page.</p>
<p class="src">Effective 14 December 2026</p>
"""

PRIVACY_KO = """
<h2>1. 수집하는 정보</h2>
<p>유성우 레이더는 회원 가입이 없고, 이름·전화번호·이메일을 요구하지 않습니다. 관측 판독기에 입력한 좌표는 브라우저 메모리에서만 쓰이며 서버에 저장하지 않습니다.</p>
<h2>2. 외부 전송</h2>
<p>관측 판독 시 선택한 위치의 위도·경도가 기상 예보를 받기 위해 Open-Meteo(open-meteo.com)로 전송됩니다. 이는 날씨를 조회하기 위한 좌표값이며, 개인을 식별하는 정보는 포함되지 않습니다.</p>
<h2>3. 쿠키와 광고</h2>
<p>이 사이트는 자체적으로 쿠키를 사용하지 않습니다. 다만 Google AdSense 광고가 게재될 경우 Google 및 파트너가 쿠키를 사용해 광고를 제공할 수 있습니다.</p>
<ul>
<li>Google은 제3자 공급업체로서 쿠키를 사용해 이전 방문 기록에 기반한 광고를 게재할 수 있습니다.</li>
<li>Google의 광고 쿠키 사용으로 Google과 파트너가 이 사이트 및 다른 사이트 방문 기록에 기반해 광고를 표시할 수 있습니다.</li>
<li>광고 맞춤설정은 <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank">Google 광고 설정</a>에서 해제할 수 있습니다.</li>
<li>제3자 공급업체의 쿠키 사용은 <a href="https://policies.google.com/technologies/ads" rel="nofollow noopener" target="_blank">Google 광고 정책</a>을 참고하세요.</li>
</ul>
<h2>4. 접속 기록</h2>
<p>호스팅 사업자(Vercel)가 서비스 제공을 위해 접속 로그를 남길 수 있습니다. 운영자는 이 로그로 개인을 식별하지 않습니다.</p>
<h2>5. 이용자의 권리</h2>
<p>수집하는 개인정보가 없으므로 열람·정정·삭제를 요청할 대상이 제한적입니다. 문의는 <a href="/contact.html">문의 페이지</a>로 주세요.</p>
<h2>6. 아동</h2>
<p>이 서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 아동의 개인정보를 의도적으로 수집하지 않습니다.</p>
<p class="src">시행일: 2026-12-14</p>
"""

PRIVACY_EN = """
<h2>1. What we collect</h2>
<p>There is no sign-up, and we do not ask for your name, phone number or email. Coordinates you enter in the reader stay in browser memory and are never stored on a server.</p>
<h2>2. Third-party requests</h2>
<p>When you run the reader, the latitude and longitude you chose are sent to Open-Meteo (open-meteo.com) to fetch a forecast. That is a coordinate pair for a weather lookup and contains no identifying information.</p>
<h2>3. Cookies and advertising</h2>
<p>This site sets no cookies of its own. If Google AdSense advertising is displayed, Google and its partners may use cookies to serve ads.</p>
<ul>
<li>Google, as a third-party vendor, uses cookies to serve ads based on prior visits.</li>
<li>Google's use of advertising cookies enables it and its partners to serve ads based on visits to this and other sites.</li>
<li>You can opt out of personalised advertising in <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank">Google Ad Settings</a>.</li>
<li>See <a href="https://policies.google.com/technologies/ads" rel="nofollow noopener" target="_blank">Google's advertising policies</a> for third-party cookie use.</li>
</ul>
<h2>4. Server logs</h2>
<p>The hosting provider (Vercel) may keep access logs to deliver the service. The operator does not use them to identify individuals.</p>
<h2>5. Your rights</h2>
<p>Because no personal data is collected, there is little to access, correct or delete. Contact us via the <a href="/en/contact.html">contact page</a> with any question.</p>
<h2>6. Children</h2>
<p>The service is not directed at children under 14 and does not knowingly collect their data.</p>
<p class="src">Effective 14 December 2026</p>
"""

CONTACT_KO = """
<p>서비스 오류, 계산값이 이상한 경우, 자료 출처 정정 요청은 아래 경로로 보내 주세요. 무엇을 어느 위치에서 보셨는지(관측지 이름이나 좌표, 시각)를 함께 적어 주시면 확인이 빠릅니다.</p>
<h2>오류·정정 요청</h2>
<p>GitHub 저장소의 이슈로 남겨 주세요: <a href="https://github.com/jominsu039-code/meteor-sky-radar/issues" rel="noopener" target="_blank">meteor-sky-radar 이슈</a></p>
<h2>자주 받는 문의</h2>
<ul>
<li><b>점수와 다른 날씨 앱의 예보가 다릅니다.</b> 이 사이트는 Open-Meteo(ECMWF 모델)를 씁니다. 기상청 예보와 값이 다를 수 있고, 둘 다 맞을 수도 틀릴 수도 있습니다.</li>
<li><b>월출 시각이 1~2분 다릅니다.</b> 계산식의 정밀도 차이입니다. 관측에는 영향이 없습니다.</li>
<li><b>관측지를 추가해 주세요.</b> 이름과 좌표를 보내 주시면 검토 후 표에 넣습니다.</li>
</ul>
<h2>운영</h2>
<p>하오딘 · 사업자등록번호 567-41-01368 · 통신판매업 신고 제2026-인천서해-1445호</p>
"""

CONTACT_EN = """
<p>For bugs, odd numbers, or corrections to sources, use the route below. Telling us where you saw it (site name or coordinates, and the time) gets it checked faster.</p>
<h2>Bugs and corrections</h2>
<p>Open an issue on the GitHub repository: <a href="https://github.com/jominsu039-code/meteor-sky-radar/issues" rel="noopener" target="_blank">meteor-sky-radar issues</a></p>
<h2>Common questions</h2>
<ul>
<li><b>Your score disagrees with another weather app.</b> This site uses Open-Meteo (ECMWF models), which differs from Korea's KMA forecast. Either can be right.</li>
<li><b>Moonrise is a minute or two off.</b> That is formula precision, not an error that matters for observing.</li>
<li><b>Please add a site.</b> Send the name and coordinates and we will review it.</li>
</ul>
<h2>Operator</h2>
<p>HAODIN · business registration 567-41-01368 · e-commerce registration 2026-Incheon Seohae-1445 (Korea)</p>
"""


def static_page(lang, slug, title, desc, body_html, active=""):
    ko = lang == "ko"
    base = "" if ko else "/en"
    path = f"{base}/{slug}.html"
    alt = [("ko", f"/{slug}.html"), ("en", f"/en/{slug}.html")]
    html = head(lang, f"{title} | {SITE_KO if ko else SITE_EN}", desc, path, "", "", alt)
    html += notice(lang) + header(lang, active)
    html += f"""
<article class="wrap article">
  <header class="article__head">
    <p class="kicker">{'유성우 레이더' if ko else 'METEOR SKY RADAR'}</p>
    <h1>{title}</h1>
    <p class="dek">{desc}</p>
  </header>
  <div class="prose">
    {body_html}
  </div>
</article>
"""
    html += footer(lang)
    write(path.lstrip("/"), html)


# --------------------------------------------------------------------- 404·정적 파일
def not_found():
    path = "/404.html"
    html = head("ko", f"페이지를 찾을 수 없습니다 | {SITE_KO}",
                "요청한 페이지가 없습니다.", path, "", '<meta name="robots" content="noindex">\n')
    html += notice("ko") + header("ko", "")
    html += """
<section class="wrap article">
  <header class="article__head">
    <p class="kicker">404</p>
    <h1>페이지를 찾을 수 없습니다</h1>
    <p class="dek">주소가 바뀌었거나 잘못 입력된 것 같습니다.</p>
  </header>
  <div class="prose">
    <ul>
      <li><a href="/index.html">오늘 밤 관측 판독기</a></li>
      <li><a href="/guides/">관측 가이드 8편</a></li>
      <li><a href="/en/index.html">English version</a></li>
    </ul>
  </div>
</article>
"""
    html += footer("ko")
    write("404.html", html)


def sitemap():
    urls = [("/", "1.0", "daily")]
    for lang, guides in (("ko", KO_GUIDES), ("en", EN_GUIDES)):
        base = "" if lang == "ko" else "/en"
        urls.append((f"{base}/index.html", "0.9", "daily"))
        urls.append((f"{base}/guides/", "0.8", "weekly"))
        for g in guides:
            urls.append((f"{base}/guides/{g['slug']}.html", "0.7", "monthly"))
        for s in ("about", "terms", "privacy", "contact"):
            urls.append((f"{base}/{s}.html", "0.4", "monthly"))
    items = ""
    for u, pr, cf in urls:
        items += (f"  <url>\n    <loc>{BASE}{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n"
                  f"    <changefreq>{cf}</changefreq>\n    <priority>{pr}</priority>\n  </url>\n")
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + items + "</urlset>\n")
    write("sitemap.xml", xml)


def robots():
    write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")


def ads_txt():
    write("ads.txt", ADS_TXT)


# --------------------------------------------------------------------- main
def main():
    build_data_js()

    index_page("ko")
    index_page("en")

    guides_index("ko")
    guides_index("en")

    for g in KO_GUIDES:
        guide_page(g, "ko", KO_GUIDES)
    for g in EN_GUIDES:
        guide_page(g, "en", EN_GUIDES)

    static_page("ko", "about", "소개", "유성우 레이더가 계산하는 것과 계산하지 않는 것, 자료 출처와 운영 주체를 안내합니다.", ABOUT_KO, "about")
    static_page("en", "about", "About", "What Meteor Sky Radar computes, what it does not, the data sources behind it and who runs it.", ABOUT_EN, "about")
    static_page("ko", "terms", "이용약관", "서비스 이용 조건, 정보의 성격과 책임의 한계, 금지 행위와 광고 게재에 대한 약관입니다.", TERMS_KO)
    static_page("en", "terms", "Terms of use", "Terms of use for Meteor Sky Radar: what the service is, the nature of the data, liability and advertising.", TERMS_EN)
    static_page("ko", "privacy", "개인정보처리방침", "수집하는 정보, 기상 조회 시 외부 전송, 쿠키와 구글 애드센스 광고, 접속 기록에 대한 방침입니다.", PRIVACY_KO)
    static_page("en", "privacy", "Privacy policy", "What we collect, the weather request sent to Open-Meteo, cookies and Google AdSense advertising.", PRIVACY_EN)
    static_page("ko", "contact", "문의", "오류 신고, 계산값 정정 요청, 관측지 추가 요청을 보내는 방법을 안내합니다.", CONTACT_KO)
    static_page("en", "contact", "Contact", "How to report a bug, request a correction or suggest a new observing site.", CONTACT_EN)

    not_found()
    sitemap()
    robots()
    ads_txt()

    # 빌드 산출물 점검
    pages = []
    for dirpath, _, files in os.walk(ROOT):
        if "/assets" in dirpath or "/_dev" in dirpath or "/.git" in dirpath:
            continue
        for f in files:
            if f.endswith(".html"):
                pages.append(os.path.join(dirpath, f))
    print(f"built {len(pages)} html pages")


if __name__ == "__main__":
    main()
