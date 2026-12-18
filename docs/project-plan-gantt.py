"""Generate the December 18 aiNavLog checkpoint chart. End dates are exclusive."""
from datetime import date, timedelta
from html import escape
from pathlib import Path

START = date(2026, 11, 23)
LEFT, SCALE = 326, 12
NAVY, MUTED = '#102e45', '#456073'
TEAL, BLUE, AMBER = '#087564', '#225d9f', '#96520d'
ROWS = [
    ('Electrical stabilization', 'Original window', '2026-11-23', '2026-12-05', AMBER),
    ('Engine maintenance', 'Verified', '2026-12-07', '2026-12-19', TEAL),
    ('Google and Facebook sign-in', 'Next', '2026-12-21', '2027-01-02', BLUE),
    ('Route log', 'Planned', '2027-01-04', '2027-01-16', BLUE),
    ('Route story', 'Planned', '2027-01-18', '2027-01-30', BLUE),
    ('Distribution and CI', 'Ongoing', '2026-11-23', '2027-01-30', MUTED),
]


def x(day):
    return LEFT + (day - START).days * SCALE


def main():
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="754" '
           'viewBox="0 0 1180 754" role="img" aria-labelledby="title desc">',
           '<title id="title">aiNavLog project plan, December 18, 2026</title>',
           '<desc id="desc">Maintenance verified on three platforms. Google and Facebook sign-in precedes the route log. '
           'Live engine status is deferred beyond the January prototype.</desc>',
           '<style>text{font-family:Arial,sans-serif}</style>']

    def box(left, top, width, height, fill, radius=0):
        svg.append(f'<rect x="{left}" y="{top}" width="{width}" height="{height}" '
                   f'rx="{radius}" fill="{fill}"/>')

    def text(left, baseline, label, size=16, color=NAVY, weight=400, anchor='start'):
        svg.append(f'<text x="{left}" y="{baseline}" font-size="{size}" fill="{color}" '
                   f'font-weight="{weight}" text-anchor="{anchor}">{escape(label)}</text>')

    box(0, 0, 1180, 754, 'white')
    box(0, 0, 1180, 106, NAVY)
    text(28, 45, 'aiNavLog  /  Project plan', 32, 'white', 700)
    text(1150, 43, '18 DEC 2026', 17, '#a2eadb', 700, 'end')
    text(28, 81, 'Maintenance verified on Windows 0.1.16, iOS 1.0.0 (16) and Android 1.0.0 (16)', 21, 'white')
    text(28, 145, 'JAN 2027 PROTOTYPE', 16, MUTED, 700)
    for week in range(10):
        day = START + timedelta(weeks=week)
        xx = x(day)
        text(xx+4, 145, day.strftime('%b %d'), 15, MUTED, 700)
        box(xx, 160, 1, 396, '#d6e3ec')
    for i, (label, status, start, end, color) in enumerate(ROWS):
        y = 160 + 66*i
        box(24, y, 1128, 1, '#d6e3ec')
        text(28, y+27, label, 19, NAVY, 700)
        text(28, y+49, status, 16, color)
        first, stop = map(date.fromisoformat, (start, end))
        last = stop - timedelta(days=1)
        right = str(last.day) if first.month == last.month else f'{last:%b} {last.day}'
        caption = f'{first:%b} {first.day}–{right}'
        if i == 5:
            caption = 'Review delivery and automated checks at each milestone'
        box(x(first), y+15, x(stop)-x(first), 36, color, 6)
        text((x(first)+x(stop))//2, y+39, caption, 16, 'white', 700, 'middle')
    box(24, 566, 1132, 66, '#e7f2ff', 8)
    text(40, 606, 'DEC 31 REVIEW', 16, BLUE, 700)
    text(212, 606, 'Verify Google and Facebook sign-in and access to existing boat records.', 20, NAVY, 700)
    box(24, 642, 1132, 66, '#fff3e2', 8)
    text(40, 682, 'DEFERRED', 16, AMBER, 700)
    text(212, 682, 'Live Engine status  •  DataHub Pro access for aiNavLog is unconfirmed.', 19)
    text(28, 737, 'Electrical recovery and data retention still need testing. Dates are provisional. Route story is a separate follow-up.', 16, MUTED)
    svg.append('</svg>')
    output = Path(__file__).parent / 'images/project-plan-gantt.svg'
    output.write_text('\n'.join(svg)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
