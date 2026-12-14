"""제출받은 평가계획서(HWP/HWPX)를 읽어 public/data/plans.json 에 넣는다.

사용법 (프로젝트 폴더에서):
  python tools/import_plan.py 제출폴더                 # 폴더 안의 .hwp/.hwpx 모두
  python tools/import_plan.py 파일1.hwp 파일2.hwpx      # 파일 지정
  python tools/import_plan.py 제출폴더 --office 강서양천  # 교육지원청 지정
  python tools/import_plan.py 제출폴더 --dry-run         # 읽기만 하고 저장 안 함
  python tools/import_plan.py --remove-dummy             # 더미 자료 모두 지우기

- .hwp 는 한글 프로그램(자동화)으로 .hwpx 로 바꿔서 읽는다. (한글이 설치된 PC 필요)
- 원본 파일과 PDF 를 public/files/ 에 복사한다.
- 종목·작성자처럼 양식에 없는 정보는 수행평가명과 파일 이름에서 추정한다.
  파일 이름을 '학교 이름_수행평가명.hwp' 또는 '평가계획(학교 이름).hwp' 처럼 주면 작성자를 읽는다.
- 끝나면 '확인 필요' 목록을 보여준다. plans.json 을 열어 고치면 된다.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
PLANS = ROOT / 'public' / 'data' / 'plans.json'
STDS = ROOT / 'public' / 'data' / 'standards.json'
FILES = ROOT / 'public' / 'files'
CONVERT = ROOT / 'tools' / 'hwp_convert.ps1'
DUMMY_STASH = ROOT / 'scripts' / 'dummy-plans.json'

HP = '{http://www.hancom.co.kr/hwpml/2011/paragraph}'
HC = '{http://www.hancom.co.kr/hwpml/2011/core}'

EVAL_TYPES = ['서술', '논술', '구술', '토의·토론', '포트폴리오', '프로젝트', '실기평가', '기타']
EVALUATORS = ['교사평가', '자기평가', '동료평가']
MODES = ['모둠별 수행', '개인별 수행']
SPORTS = [
    '농구', '배구', '빅발리볼', '축구', '풋살', '핸드볼', '플로어볼', '플라잉디스크', '얼티미트', '럭비', '티볼', '소프트볼', '야구', '킨볼',
    '배드민턴', '탁구', '테니스', '피클볼', '족구', '세팍타크로', '줄넘기', '음악 줄넘기', '육상', '달리기', '멀리뛰기', '높이뛰기',
    '허들', '수영', '태권도', '씨름', '유도', '레슬링', '매트', '뜀틀', '평균대', '체조', '댄스', '라인댄스', '방송댄스', '치어리딩',
    '민속무용', '강강술래', '탈춤', '오리엔티어링', '스포츠클라이밍', '등산', '자전거', '크로스핏', '서킷', '체력', '건강', '피구',
    '골프', '스키', '빙상', '컬링', '양궁', '사격', '카누', '스포츠 스태킹', '하이록스',
]


# ---------------- HWPX 읽기 ----------------

def para_text(p):
    out = []
    for t in p.iter(HP + 't'):
        if t.text:
            out.append(t.text)
        for c in t:
            if c.tag in (HP + 'tab', HP + 'fwSpace'):
                out.append(' ')
            if c.tail:
                out.append(c.tail)
    return ''.join(out).strip()


def cell_lines(tc):
    sub = tc.find(HP + 'subList')
    if sub is None:
        return []
    return [para_text(p) for p in sub.findall(HP + 'p')]


def table_grid(tbl):
    grid = {}
    for tr in tbl.findall(HP + 'tr'):
        for tc in tr.findall(HP + 'tc'):
            a = tc.find(HP + 'cellAddr')
            s = tc.find(HP + 'cellSpan')
            r, c = int(a.get('rowAddr')), int(a.get('colAddr'))
            grid[(r, c)] = {
                'lines': [l for l in cell_lines(tc)],
                'rs': int(s.get('rowSpan')),
                'cs': int(s.get('colSpan')),
                'tc': tc,
            }
    return grid


def text_of(cell):
    return '\n'.join(l for l in cell['lines'] if l.strip()) if cell else ''


def clean_line(s):
    return re.sub(r'^[\s․·\-‐–•ㆍ◎○]+', '', s).strip()


def top_tables(root):
    """본문 문단 바로 아래(표 안의 표 제외)에 있는 표들"""
    out = []
    for p in root.findall(HP + 'p'):
        for run in p.findall(HP + 'run'):
            out.extend(run.findall(HP + 'tbl'))
    return out


def all_text(tbl):
    return ' '.join(text_of(c) for c in table_grid(tbl).values())


def right_of(grid, label):
    """label 칸의 오른쪽 칸. 글자가 똑같은 칸을 먼저 찾고, 없으면 label 을 포함하는 칸"""
    norm = lambda cell: re.sub(r'\s+', '', text_of(cell))  # noqa: E731
    for exact in (True, False):
        for (r, c), cell in sorted(grid.items()):
            t = norm(cell)
            if (t == label) if exact else (label in t):
                nxt = grid.get((r, c + cell['cs']))
                if nxt:
                    return nxt
    return None


def checked(text, labels):
    sel = []
    for l in labels:
        m = re.search(r'([■□☑☐✔✓▣])\s*' + re.escape(l), text)
        if m and m.group(1) in '■☑✔✓▣':
            sel.append(l)
    etc = None
    m = re.search(r'[■☑✔✓▣]\s*기타\s*\(([^)]*)\)', text)
    if m:
        etc = m.group(1).strip()
    return sel, etc


def first_num(s):
    nums = re.findall(r'\d+(?:\.\d+)?', s or '')
    return [float(n) if '.' in n else int(n) for n in nums]


def guess_measure(values):
    """채점 기준 글에서 측정 방식(횟수·시간·거리·점수)과 단위를 짐작한다. 못 알아보면 루브릭."""
    joined = ' '.join(values)
    if re.search(r'\d\s*분\s*\d', joined):  # '1분 30초' 같은 복합 표기는 숫자 판정을 하지 않는다
        return 'rubric', None, None
    if re.search(r'\d\s*(초|분)', joined) or re.search(r'\d+\.\d+\s*~', joined):
        unit = '분' if re.search(r'\d\s*분', joined) else '초'
        return 'time', unit, 'lower'
    if re.search(r'\d\s*(cm|m|미터)(?![a-zA-Z가-힣])', joined):
        return 'distance', ('cm' if 'cm' in joined else 'm'), 'higher'
    if re.search(r'\d\s*(개|회|번)', joined):
        return 'count', ('개' if '개' in joined else '회'), 'higher'
    if re.search(r'\d\s*점', joined):
        return 'score', '점', 'higher'
    return 'rubric', None, None


def boundary(text, better):
    ns = first_num(text)
    if not ns:
        return None
    if better == 'lower':
        return max(ns)
    return min(ns) if '~' in text else ns[0]


LEVEL_WORDS = r'(?:[A-E]|최상|상|중|하|매우\s*잘함|잘함|보통|노력\s*요[함참]|미흡|우수|양호|최하)'
LEVEL_RE = re.compile(r'^(' + LEVEL_WORDS + r')\s*(?:\(([^)]*)\))?$')
POINTS_RE = re.compile(r'^\d+(?:\.\d+)?\s*점?\s*(?:\([^)]*\))?$')
HEADER_WORDS = ('평가요소', '평가 요소', '채점 기준', '채점기준', '평가기준', '평가 기준', '성취수준', '성취 수준', '배점', '남', '여', '남여',
                '남·여', '구분', '척도', '점수', '기준', '성취도')
LEVEL_FIX = {'노력요함': '노력 요함', '노력요참': '노력 요함', '매우잘함': '매우 잘함'}  # 노력요참: 자주 나온 오타


def one_line(cell):
    return ' '.join(l.strip() for l in cell['lines'] if l.strip()) if cell else ''


def level_of(text):
    """'A', '잘함', 'A (30점)' → ('A', '30점'). 성취수준 칸이 아니면 None"""
    m = LEVEL_RE.match((text or '').strip())
    if not m:
        return None
    lab = re.sub(r'\s+', '', m.group(1))
    return LEVEL_FIX.get(lab, lab), (m.group(2) or '').strip()


def points_text(p):
    """'25' → '25점', '5(기본점수)' → '5점(기본점수)', '100점' → '100점'"""
    m = re.match(r'^(\d+(?:\.\d+)?)\s*점?\s*(.*)$', p.strip())
    return f'{m.group(1)}점{m.group(2)}' if m else p.strip()


def with_points(text, pts):
    return f'{text} (배점 {pts})' if pts else text


def monotonic(vals, better):
    nums = [v for v in vals if v is not None]
    if len(nums) < 2:
        return False
    pairs = list(zip(nums, nums[1:]))
    return all(a > b for a, b in pairs) if better == 'higher' else all(a < b for a, b in pairs)


def scoring_title(g, elements, idx):
    head = one_line(g.get((0, 0))) if g.get((0, 0)) else ''
    m = re.search(r'\(([^)]+)\)', head)
    if m and re.sub(r'\s+', '', head).startswith('평가요소'):
        return m.group(1).strip()
    for e in elements:
        m = re.search(r'(.+?)에\s*대해\s*평가', e)
        if m:
            return clean_line(m.group(1))
    return f'채점 기준 {idx}'


def parse_scoring(tbl, idx):
    """채점 기준 표 하나 → ScoringTable 목록 (가로·세로가 뒤바뀐 표는 여러 개가 나올 수 있음)"""
    g = table_grid(tbl)
    rows_all = sorted({r for r, _ in g})

    # (1) 성취수준이 열 머리글에 있는 표 (상/중/하가 가로로 나열)
    r0 = {c: x for (r, c), x in g.items() if r == 0}
    top_levels = {c: level_of(one_line(x)) for c, x in r0.items() if c > 0}
    if len([v for v in top_levels.values() if v]) >= 2:
        out = []
        for r in rows_all[1:]:
            label = one_line(g.get((r, 0)))
            if not label:
                continue
            rows = []
            for c, lv in sorted(top_levels.items()):
                if lv and g.get((r, c)):
                    rows.append({'level': lv[0], 'male': with_points(one_line(g[(r, c)]), lv[1])})
            out.append({'title': label, 'elements': [], 'measure': 'rubric', 'genderSplit': False, 'rows': rows})
        return out

    # (2) 성취수준 열 찾기: 성취수준 글(A~E, 잘함…)이 가장 많이 든 열
    counts = {}
    for (r, c), x in g.items():
        if r > 0 and level_of(one_line(x)):
            counts[c] = counts.get(c, 0) + 1
    level_col = max(counts, key=lambda c: (counts[c], -c)) if counts and max(counts.values()) >= 2 else None

    def is_head_row(r):
        cells = [one_line(x) for (rr, c), x in g.items() if rr == r and c != 0]
        return all(not POINTS_RE.match(s) and (len(s) <= 12 or (len(s) <= 25 and any(w in s for w in ('채점', '기준', '배점', '척도', '점수'))))
                   for s in cells)

    if level_col is not None:
        body_start = min(r for (r, c), x in g.items() if c == level_col and level_of(one_line(x)))
    else:
        body_start = next((r for r in rows_all if r > 0 and not is_head_row(r)), rows_all[-1] + 1)
    head_rows = [r for r in rows_all if r < body_start]
    body_rows = [r for r in rows_all if r >= body_start]

    # 평가요소 칸: 첫 열에서 머리글 낱말이 아닌 글 (첫 열이 행마다 이름표인 표는 제외)
    first_col = sorted((r, x) for (r, c), x in g.items() if c == 0 and r >= 0)
    elem_cells = [] if level_col == 0 else [(r, x) for r, x in first_col if one_line(x) and re.sub(r'\s+', '', one_line(x)) not in
                  {re.sub(r'\s+', '', w) for w in HEADER_WORDS} and not re.match(r'^평가\s*요소\s*\d*', one_line(x))]
    row_labeled = level_col is None and len([1 for r, x in elem_cells if r >= body_start]) >= max(2, len(body_rows))
    elements = []
    if not row_labeled:
        for r, x in elem_cells:
            elements += [clean_line(l) for l in x['lines'] if clean_line(l)]

    # 열 역할: 점수(배점) 열 / 기준 열
    def col_cells(c):
        return [(r, g[(r, c)]) for r in body_rows if (r, c) in g]

    skip = {0} | ({level_col} if level_col is not None else set())
    cols = sorted({c for (r, c) in g if r in body_rows and c not in skip})
    points_col, crit_cols = None, []
    for c in cols:
        vals = [one_line(x) for _, x in col_cells(c) if one_line(x)]
        if vals and all(POINTS_RE.match(v) for v in vals) and points_col is None and len(cols) > 1:
            points_col = c
        else:
            crit_cols.append(c)

    def head_label(c):
        for r in reversed(head_rows):
            x = g.get((r, c))
            if x:
                t = one_line(x)
                if re.sub(r'\s+', '', t) not in {re.sub(r'\s+', '', w) for w in HEADER_WORDS}:
                    return t
                return t if t in ('남', '여') else ''
        return ''

    labels = {c: head_label(c) for c in crit_cols}
    split = len(crit_cols) == 2 and labels[crit_cols[0]] == '남' and labels[crit_cols[1]] == '여'
    if len(crit_cols) > 2 or (len(crit_cols) == 2 and not split):
        pass  # 여러 기준 열은 한 칸에 이어 쓴다
    # 행 만들기
    level_at = {}
    if level_col is not None:
        for (r, c), x in g.items():
            if c == level_col and level_of(one_line(x)):
                for k in range(r, r + x['rs']):
                    level_at[k] = level_of(one_line(x))
    rows = []
    for r in body_rows:
        crit = {c: clean_line(one_line(g[(r, c)])) for c in crit_cols if (r, c) in g and clean_line(one_line(g[(r, c)]))}
        if not crit:
            continue
        pts = points_text(one_line(g[(r, points_col)])) if points_col is not None and (r, points_col) in g and one_line(g[(r, points_col)]) else ''
        if level_col is not None:
            lv = level_at.get(r)
            if not lv:
                continue
            label, lpts = lv
            pts = pts or lpts
        elif row_labeled:
            label, pts = one_line(g.get((r, 0))), ''
        else:
            label, pts = pts or '', ''
        if split:
            male, female = crit.get(crit_cols[0], ''), crit.get(crit_cols[1], '')
            rows.append({'level': label, 'male': with_points(male, pts), 'female': female, '_m': male, '_f': female})
        elif len(crit_cols) > 1:
            text = ' / '.join((f'{labels[c]}: ' if labels[c] else '') + crit[c] for c in crit_cols if c in crit)
            rows.append({'level': label, 'male': with_points(text, pts), '_m': ''})
        else:
            text = crit.get(crit_cols[0], '') if crit_cols else ''
            if POINTS_RE.match(text):  # 기준 칸에 점수만 있는 표 ('30' → '30점')
                text = points_text(text)
            rows.append({'level': label, 'male': with_points(text, pts), '_m': text})

    multi = len(crit_cols) > 1 and not split
    measure, unit, better = ('rubric', None, None) if multi or not rows else guess_measure(
        [x['_m'] for x in rows] + [x.get('_f', '') for x in rows])
    if measure != 'rubric':
        ms = [boundary(x['_m'], better) for x in rows[:-1]]
        fs = [boundary(x['_f'], better) for x in rows[:-1]] if split else []
        if not monotonic(ms, better) or (split and not monotonic(fs, better)):
            measure, unit, better = 'rubric', None, None
    for i, x in enumerate(rows):
        if measure != 'rubric' and i < len(rows) - 1:
            x['m'] = boundary(x['_m'], better)
            if split:
                x['f'] = boundary(x['_f'], better)
        x.pop('_m', None)
        x.pop('_f', None)
    t = {
        'title': scoring_title(g, elements, idx),
        'elements': elements,
        'measure': measure,
        'genderSplit': split,
        'rows': rows,
    }
    if unit is not None:
        t['unit'] = unit
    if better:
        t['better'] = better
    return [t]


def split_items(s):
    """쉼표·줄바꿈으로 나누되 괄호 안의 쉼표는 그대로 둔다"""
    out, depth, cur = [], 0, ''
    for ch in s or '':
        if ch in '([（':
            depth += 1
        elif ch in ')]）':
            depth = max(0, depth - 1)
        if ch in ',\n' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


def parse_hwpx(path, std_codes):
    z = zipfile.ZipFile(path)
    sec_names = sorted(n for n in z.namelist() if re.match(r'Contents/section\d+\.xml', n))
    roots = [ET.fromstring(z.read(n)) for n in sec_names]
    tables = [t for r in roots for t in top_tables(r)]
    paras = [para_text(p) for r in roots for p in r.findall(HP + 'p')]
    warn = []

    basic = next((t for t in tables if '수행평가명' in all_text(t)), None)
    if basic is None:
        raise ValueError('수행평가명 표를 찾지 못했습니다 (양식이 다른 파일일 수 있음)')
    g = table_grid(basic)
    title = text_of(right_of(g, '수행평가명')).replace('\n', ' ').strip()
    std_text = text_of(right_of(g, '성취기준'))
    standards = re.findall(r'\[(\d+[^\]\s]*?-\d+)\]', std_text)
    unknown = [c for c in standards if c not in std_codes]
    if unknown:
        warn.append(f'교육과정에 없는 성취기준 코드: {unknown}')
    intent = text_of(right_of(g, '평가의도')).replace('\n', ' ')
    devices = text_of(right_of(g, '기기'))
    apps = text_of(right_of(g, '앱'))
    dcontent = text_of(right_of(g, '내용')) if right_of(g, '기기') else ''
    types, etc = checked(text_of(right_of(g, '평가유형')), EVAL_TYPES)
    evaluators, _ = checked(text_of(right_of(g, '평가주체')), EVALUATORS)
    modes, _ = checked(text_of(right_of(g, '평가방식')), MODES)
    contents_cell = right_of(g, '평가내용')
    contents = [clean_line(l) for l in (contents_cell['lines'] if contents_cell else []) if clean_line(l)]

    def head_of(tb):
        gg = table_grid(tb)
        return re.sub(r'\s+', '', ' '.join(text_of(x) for (r, c), x in sorted(gg.items()) if r == 0))

    ach_tables = [x for x in tables if head_of(x).startswith('성취도') or ('성취수준' in head_of(x) and '성취특성' in head_of(x))]
    exp_tables = [x for x in tables if re.match(r'(평가설명|수업설명|평가도해)', head_of(x))]
    scoring = []
    for x in tables:
        if x is basic or x in ach_tables or x in exp_tables:
            continue
        scoring += parse_scoring(x, len(scoring) + 1)
    if not scoring:
        warn.append('채점 기준 표를 찾지 못함')
    for st in scoring:
        if not st['rows']:
            warn.append(f'채점 기준 표 "{st["title"]}" 의 성취수준 행을 읽지 못함')

    achievement = []
    if ach_tables:
        ag = table_grid(ach_tables[0])
        hdr = {c: re.sub(r'\s+', '', text_of(x)) for (r, c), x in ag.items() if r == 0}
        text_col = max([c for c, h in hdr.items() if h in ('성취수준', '성취특성')] or [1])
        extras = [c for c in sorted(hdr) if 0 < c < text_col]
        for r in sorted({r for r, _ in ag if r > 0}):
            label = one_line(ag.get((r, 0)))
            body = one_line(ag.get((r, text_col)))
            if not label or not body:
                continue
            lv = level_of(label)
            pre = ' '.join(f'({text_of(ag[(0, c)]).strip()} {one_line(ag[(r, c)])})' for c in extras if (r, c) in ag and one_line(ag[(r, c)]))
            achievement.append({'level': lv[0] if lv else LEVEL_FIX.get(re.sub(r'\s+', '', label), label), 'text': (pre + ' ' + body).strip()})
    else:
        warn.append('성취수준 표를 찾지 못함')
    if ach_tables and not achievement:
        warn.append('성취수준 표를 읽지 못함')

    explanation = {}
    image = None
    exp = exp_tables[0] if exp_tables else None
    if exp is not None:
        eg = table_grid(exp)
        body = [c for (r, cc), c in sorted(eg.items()) if r > 0]
        txt = '\n'.join(text_of(c) for c in body).strip()
        if txt:
            explanation['text'] = txt
        for c in body:
            img = c['tc'].find('.//' + HC + 'img')
            if img is not None:
                ref = img.get('binaryItemIDRef')
                cand = [n for n in z.namelist() if n.startswith('BinData/') and Path(n).stem == ref]
                if cand:
                    image = (Path(cand[0]).suffix.lower(), z.read(cand[0]))
                break

    grade = None
    for pat in (r'가\.\s*[^❶\d]{0,12}?([1-6])\s*학년', r'대상\S*\s*:?\s*[^❶\d]{0,8}?([1-6])\s*학년'):
        for t in paras:
            m = re.search(pat, t)
            if m:
                grade = int(m.group(1))
                break
        if grade:
            break
    if not grade:
        for t in paras[:8]:
            m = re.search(r'([1-6])\s*학년', t)
            if m:
                grade = int(m.group(1))
                break
    doc_title = next((t for t in paras[:4] if t and '학년' not in t and len(t) <= 40), '')
    doc_title = re.sub(r'\(예시\)', '', doc_title)
    doc_title = re.sub(r'[\s_]*\([^)]*\)\s*$', '', doc_title)  # 끝의 (학교 이름) 같은 괄호는 개인 정보라 지운다
    doc_title = re.sub(r'\s*작성$', '', doc_title).strip()

    level = course = None
    if standards:
        c0 = standards[0]
        level = {'4': '초등학교', '6': '초등학교', '9': '중학교'}.get(c0.split('체')[0])
        if c0.startswith('12'):
            level = '고등학교'
            course = {'체육1': '체육1', '체육2': '체육2', '운건': '운동과 건강', '스문': '스포츠 문화', '스과': '스포츠 과학',
                      '스생1': '스포츠 생활1', '스생2': '스포츠 생활2'}.get(re.match(r'12(체육1|체육2|운건|스문|스과|스생1|스생2)', c0).group(1))
    if not level:
        warn.append('학교급을 성취기준에서 알 수 없음')
        level = '중학교'
    if not grade:
        warn.append('학년을 찾지 못함')
        grade = 1

    sport = next((s for s in sorted(SPORTS, key=len, reverse=True) if s in title), None)
    if not sport:
        warn.append('종목을 수행평가명에서 찾지 못함 → plans.json 에서 sport 를 고치세요')
        sport = '미분류'

    plan = {
        'title': title,
        'docTitle': doc_title or None,
        'schoolLevel': level,
        'grade': grade,
        'course': course,
        'sport': sport,
        'standards': standards,
        'intent': intent,
        'digital': {
            'devices': split_items(devices),
            'apps': split_items(apps),
            'content': dcontent.replace('\n', ' '),
        },
        'methods': {k: v for k, v in {'types': types, 'typeEtc': etc, 'evaluators': evaluators, 'modes': modes}.items() if v is not None},
        'contents': contents,
        'scoring': scoring,
        'achievement': achievement,
        'explanation': explanation,
    }
    return {k: v for k, v in plan.items() if v is not None}, image, warn


# ---------------- 파일 처리 ----------------

def hwp_pids():
    r = subprocess.run(['tasklist', '/FI', 'IMAGENAME eq Hwp.exe', '/FO', 'CSV', '/NH'], capture_output=True, text=True, errors='replace')
    return set(re.findall(r'"Hwp\.exe","(\d+)"', r.stdout))


def convert(src, outs, timeout=120):
    """한글을 한 번 열어 outs(확장자로 형식 결정)로 저장한다. 시간이 넘으면 이 변환이 띄운 한글만 끈다."""
    cmd = ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(CONVERT), '-In', str(src), '-Out', '|'.join(str(o) for o in outs)]
    before = hwp_pids()
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')
    try:
        out, err = proc.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        proc.kill()
        out, err = proc.communicate()
        # 이 변환 중에 새로 뜬 한글만 끈다 (원래 열려 있던 한글 창은 건드리지 않음)
        mine = set(re.findall(r'^PID (\d+)', out or '', re.M)) | (hwp_pids() - before)
        for pid in mine:
            subprocess.run(['taskkill', '/PID', str(pid), '/F'], capture_output=True)
        raise RuntimeError(f'한글이 {timeout}초 안에 응답하지 않음 (열려 있는 한글 창을 모두 닫고 다시 해 보세요)')
    missing = [str(o) for o in outs if not Path(o).exists() or Path(o).stat().st_size == 0]
    if proc.returncode != 0 or missing:
        raise RuntimeError(f'한글 변환 실패: {(err or out).strip()[:300]}')


SCHOOL_RE = re.compile(r'([가-힣]{2,8}?(?:초등학교|중학교|고등학교|여중|여고|초|중|고))(?![가-힣])')


def author_from_name(stem, with_name=False):
    """파일 이름에서 (학교, 이름)을 읽는다. 이름은 개인 정보라 with_name 을 켜지 않으면 비워 둔다."""
    m = re.search(r'\(([^)]+)\)', stem)
    part = m.group(1) if m else stem.split('_')[0]
    sm = SCHOOL_RE.search(part)
    school = sm.group(1) if sm else ''
    name = ''
    if with_name:
        rest = part.replace(school, '').replace('교사', '')
        bits = [b for b in re.split(r'[\s_,]+', rest) if b]
        name = bits[-1] if bits else ''
    return school, name


def main():
    ap = argparse.ArgumentParser(description='평가계획서 제출본 넣기')
    ap.add_argument('inputs', nargs='*')
    ap.add_argument('--office', default='')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-pdf', action='store_true', help='PDF 만들기 건너뛰기')
    ap.add_argument('--copy-original', action='store_true',
                    help='원본 HWP/HWPX/PDF 를 public/files 에 복사 (본문에 이름이 적혀 있으면 노출되므로 기본은 복사하지 않음)')
    ap.add_argument('--with-name', action='store_true', help='파일 이름에서 읽은 학교·작성자 이름도 저장 (기본은 저장하지 않음)')
    ap.add_argument('--hide-dummy', action='store_true', help='더미 자료를 plans.json 에서 빼서 scripts/dummy-plans.json 에 보관')
    ap.add_argument('--remove-dummy', action='store_true')
    a = ap.parse_args()

    plans = json.loads(PLANS.read_text(encoding='utf-8')) if PLANS.exists() else []
    if a.hide_dummy:
        dummies = [p for p in plans if p.get('dummy')]
        plans = [p for p in plans if not p.get('dummy')]
        DUMMY_STASH.write_text(json.dumps(dummies, ensure_ascii=False, indent=1), encoding='utf-8')
        PLANS.write_text(json.dumps(plans, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'더미 {len(dummies)}건을 숨겼습니다({DUMMY_STASH.relative_to(ROOT)}에 보관). 남은 자료 {len(plans)}건')
        if not a.inputs:
            return
    if a.remove_dummy:
        before = len(plans)
        plans = [p for p in plans if not p.get('dummy')]
        PLANS.write_text(json.dumps(plans, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'더미 {before - len(plans)}건을 지웠습니다. 남은 자료 {len(plans)}건')
        if not a.inputs:
            return

    std_codes = {s['code'] for s in json.loads(STDS.read_text(encoding='utf-8'))}
    files = []
    for i in a.inputs:
        p = Path(i)
        files += sorted(x for x in p.iterdir() if x.suffix.lower() in ('.hwp', '.hwpx')) if p.is_dir() else [p]
    if not files:
        ap.print_help()
        return

    FILES.mkdir(parents=True, exist_ok=True)
    review = []
    tmp = Path(tempfile.mkdtemp(prefix='evalhub_'))
    for f in files:
        pid = 'p-' + hashlib.md5(f.name.encode('utf-8')).hexdigest()[:10]
        pdf_tmp = tmp / f'{pid}.pdf'
        pdf_note = None
        try:
            hwpx = f
            want_pdf = a.copy_original and not a.no_pdf and not a.dry_run
            if f.suffix.lower() == '.hwp':
                hwpx = tmp / f'{pid}.hwpx'
                try:
                    convert(f, [hwpx] + ([pdf_tmp] if want_pdf else []))
                except RuntimeError as e:
                    if not want_pdf:
                        raise
                    pdf_note = f'PDF 만들기 실패: {e}'
                    convert(f, [hwpx])
            elif want_pdf:
                try:
                    convert(f, [pdf_tmp])
                except RuntimeError as e:
                    pdf_note = f'PDF 만들기 실패: {e}'
            plan, image, warn = parse_hwpx(hwpx, std_codes)
            if pdf_note:
                warn.append(pdf_note)
        except Exception as e:  # noqa: BLE001
            print(f'✗ {f.name}: {e}')
            review.append((f.name, [str(e)]))
            continue

        school, name = author_from_name(f.stem, a.with_name)
        if not a.with_name:
            school = ''  # 학교 이름도 개인 식별 정보가 될 수 있어 기본은 저장하지 않음
        plan = {
            'id': pid,
            **plan,
            'author': {'office': a.office, 'school': school, 'name': name},
            'files': {},
            'updated': dt.date.today().isoformat(),
        }
        if not a.dry_run:
            if a.copy_original:
                orig = FILES / f'{pid}{f.suffix.lower()}'
                shutil.copyfile(f, orig)
                plan['files'][f.suffix.lower().lstrip('.')] = f'files/{orig.name}'
                if pdf_tmp.exists() and pdf_tmp.stat().st_size > 0:
                    pdf = FILES / f'{pid}.pdf'
                    shutil.copyfile(pdf_tmp, pdf)
                    plan['files']['pdf'] = f'files/{pdf.name}'
            if image:
                ext, data = image
                img = FILES / f'{pid}-explain{ext}'
                img.write_bytes(data)
                plan['explanation']['image'] = f'files/{img.name}'
        plans = [p for p in plans if p['id'] != pid] + [plan]
        print(f'✓ {f.name} → {plan["title"]} ({plan["schoolLevel"]} {plan["grade"]}학년, {plan["sport"]}, '
              f'채점표 {len(plan["scoring"])}개, 평가 설명 그림 {"있음" if image else "없음"})')
        if warn:
            review.append((f.name, warn))

    if not a.dry_run:
        PLANS.write_text(json.dumps(plans, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'\nplans.json 저장: 전체 {len(plans)}건')
    else:
        print('\n(--dry-run: 저장하지 않음)')
        print(json.dumps(plan, ensure_ascii=False, indent=1)[:4000])
    if review:
        print('\n확인 필요:')
        for name, ws in review:
            for w in ws:
                print(f'  - {name}: {w}')
    shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()

