"""FoxBellFly price alert email: table layout and inline styles, so mail apps render it alike.

Mail apps cannot show SVG, so the logo and fox are PNG files served by the website
(public/brand/email-*.png). Everything important is also plain text, for blocked images.
"""
import html
from datetime import datetime, timezone, timedelta

CITY = {"TPE": "台北", "TYO": "東京", "SEL": "首爾"}
TAIPEI = timezone(timedelta(hours=8))
WEEKDAYS = "一二三四五六日"

FOX, NIGHT, LAVENDER, PALE = "#7340df", "#28133b", "#d2bbfa", "#efe6ff"
CORAL, CORAL_EDGE, MUTED = "#ff5a5f", "#d9373d", "#5d4f6e"
SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif"
MONO = "'Geist Mono',ui-monospace,'SF Mono',Consolas,monospace"

DISCLAIMER = ("票價來自第三方快取的搜尋結果，不是即時報價；是否含稅、行李與實際金額以訂購頁為準。"
              "目前只查「下個月出發」的票價。")

def money(value):
    return "NT$" + format(int(value), ",")

def day(value):
    """'2027-01-05T08:00:00+08:00' -> '2027-01-05（二）', keeping the local date as given."""
    if not value:
        return ""
    text = str(value)[:10]
    try:
        weekday = datetime.strptime(text, "%Y-%m-%d").weekday()
    except ValueError:
        return text
    return text + "（" + WEEKDAYS[weekday] + "）"

def booking_url(route, fare):
    origin, destination = route.split("-")
    def ddmm(v):
        return v[8:10] + v[5:7] if v else ""
    if not fare.get("depart_date"):
        return "https://www.aviasales.com/"
    # The trailing 1 is the number of adults.
    return ("https://www.aviasales.com/search/" + origin + ddmm(fare["depart_date"]) + destination
            + ddmm(fare.get("return_date")) + "1?currency=twd")

def checked_label(value):
    try:
        moment = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return ""
    return moment.astimezone(TAIPEI).strftime("%Y-%m-%d %H:%M") + "（台北時間）"

def render(msg, target_price, site_url, unsubscribe_url):
    """Return (subject, html, text) for one queued match."""
    route, fare = msg["route"], msg["cheapest"]
    origin, destination = (CITY.get(code, code) for code in route.split("-"))
    price, target = money(fare["price"]), money(target_price)
    reached = "低於" if int(fare["price"]) < int(target_price) else "達到"
    round_trip = bool(fare.get("return_date"))
    trip = "來回" if round_trip else "單程"
    usd = msg.get("cheapest_usd")
    usd_line = ("另以美金查詢的最低價約 US$" + format(int(usd["price"]), ",")) if usd else ""
    url = booking_url(route, fare)
    manage_url = site_url + "/app"

    details = [("行程", origin + " ⇄ " + destination + "（來回）" if round_trip else origin + " → " + destination + "（單程）"),
               ("去程", day(fare.get("depart_date")) or "請在訂購頁選擇"),
               ("回程", day(fare.get("return_date")) if round_trip else "無（單程票）"),
               ("人數", "1 位成人"),
               ("幣別", "新台幣（TWD）"),
               ("航空公司代碼", str(fare.get("airline") or "")),
               ("查價時間", checked_label(msg.get("checked_at")))]
    details = [(k, v) for k, v in details if v]

    subject = "叮鈴！" + origin + "→" + destination + " " + trip + " " + price + "，" + reached + "你的目標價"
    preview = origin + "→" + destination + " 查到 " + price + "，你的目標價是 " + target + "。"

    text = "\n".join(
        ["FoxBellFly 狐鈴", "", "叮鈴！降價了", origin + " → " + destination,
         "查到的最低價 " + price + "（" + reached + "你的目標價 " + target + "）"]
        + ([usd_line] if usd_line else [])
        + [""] + [k + "：" + v for k, v in details]
        + ["", "立即訂購：" + url, "", DISCLAIMER, "",
           "停止這條航線的通知：" + unsubscribe_url, "管理我的追蹤：" + manage_url])

    e = lambda v: html.escape(str(v), quote=True)
    rows = "".join(
        f'<tr><td style="padding:9px 0;border-bottom:1px dashed {LAVENDER};color:{MUTED};font-size:14px;white-space:nowrap">{e(k)}</td>'
        f'<td align="right" style="padding:9px 0 9px 16px;border-bottom:1px dashed {LAVENDER};color:{NIGHT};font-size:14px;font-weight:bold">{e(v)}</td></tr>'
        for k, v in details)
    usd_html = f'<p style="margin:2px 0 0;font-size:13px;color:{MUTED}">{e(usd_line)}</p>' if usd_line else ""

    body = f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{e(subject)}</title>
</head>
<body style="margin:0;padding:0;background:{PALE};font-family:{SANS};color:{NIGHT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{e(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PALE}" style="background:{PALE}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
<tr><td align="center" style="padding:0 0 16px">
<a href="{e(site_url)}" style="text-decoration:none"><img src="{e(site_url)}/brand/email-logo.png" width="190" alt="FoxBellFly 狐鈴" style="display:block;border:0;width:190px;height:auto;color:{FOX};font-size:22px;font-weight:bold"></a>
<div style="font-size:12px;color:{MUTED};padding-top:6px">FoxBellFly 狐鈴｜機票降價通知</div>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:24px;padding:28px 24px;text-align:center">
<img src="{e(site_url)}/brand/email-fox.png" width="132" alt="" style="display:block;margin:0 auto;border:0;width:132px;height:auto">
<p style="margin:14px 0 6px"><span style="display:inline-block;background:{FOX};color:#ffffff;font-size:13px;font-weight:bold;padding:5px 14px;border-radius:99px">叮鈴！降價了</span></p>
<h1 style="margin:10px 0 0;font-size:24px;line-height:1.4;color:{NIGHT}">{e(origin)} → {e(destination)}</h1>
<p style="margin:8px 0 0;font-family:{MONO};font-size:42px;line-height:1.2;font-weight:bold;color:{CORAL}">{e(price)}</p>
<p style="margin:4px 0 0;font-size:15px;color:{NIGHT}">{e(trip)}票價，{e(reached)}你的目標價 <strong>{e(target)}</strong></p>
{usd_html}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;text-align:left">{rows}</table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:24px auto 0">
<tr><td align="center" bgcolor="{CORAL}" style="background:{CORAL};border-bottom:4px solid {CORAL_EDGE};border-radius:99px">
<a href="{e(url)}" style="display:inline-block;padding:14px 44px;color:#ffffff;font-size:17px;font-weight:bold;text-decoration:none">立即訂購</a>
</td></tr></table>
<p style="margin:20px 0 0;font-size:12px;line-height:1.7;color:{MUTED};text-align:left">{e(DISCLAIMER)}</p>
</td></tr>
<tr><td style="padding:16px 0 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{NIGHT}" style="background:{NIGHT};border-radius:20px">
<tr><td align="center" style="padding:20px 24px;font-size:12px;line-height:1.9;color:#ffffff">
你收到這封信，是因為你在 FoxBellFly 狐鈴設定了這條航線的目標價。<br>
<a href="{e(unsubscribe_url)}" style="color:{LAVENDER};text-decoration:underline">停止這條航線的通知</a>
&nbsp;｜&nbsp;
<a href="{e(manage_url)}" style="color:{LAVENDER};text-decoration:underline">管理我的追蹤</a><br>
<a href="{e(site_url)}" style="color:#ffffff;text-decoration:none">foxbellfly.com</a>
</td></tr></table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>'''
    return subject, body, text
