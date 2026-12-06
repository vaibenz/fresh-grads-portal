import re, sys
from playwright.sync_api import sync_playwright
import os
B=os.environ.get("BASE_URL","http://localhost:3100")
shots=os.environ.get("SHOTS_DIR","/tmp/")
def ok(page, txt):
    for _ in range(40):
        page.wait_for_load_state("networkidle")
        if txt in page.inner_text("body"): return
        page.wait_for_timeout(250)
    assert txt in page.content(), f"missing {txt!r} on {page.url}"
with sync_playwright() as p:
    br=p.chromium.launch()
    def login(nric):
        ctx=br.new_context(viewport={"width":1280,"height":900})
        pg=ctx.new_page()
        pg.goto(B+"/login"); pg.click("text=Log in with Singpass >> nth=-1")
        pg.wait_for_url("**/mock-singpass**")
        pg.click(f"button:has-text('{nric}')")
        pg.wait_for_load_state("networkidle")
        return ctx,pg
    pg0=br.new_page(viewport={"width":1280,"height":900}); pg0.goto(B); pg0.screenshot(path=shots+"home.png",full_page=True)
    # foreigner refused
    ctx,pg=login("F2345678T"); ok(pg,"Citizens and Permanent Residents only"); print("FIN refused:", pg.url); ctx.close()
    # grad
    ctx,pg=login("S9912345A"); print("after login", pg.url)
    pg.fill("#name","Tan Wei Ming"); pg.fill("#email","weiming@example.com"); pg.fill("#university","Nanyang Technological University"); pg.fill("#course","Computer Engineering")
    pg.eval_on_selector("#grad_year","e=>e.removeAttribute('min')"); pg.fill("#grad_year","1999"); pg.check("#pdpa"); pg.click("button[type=submit]"); ok(pg,"graduated in the last 2 years"); print("bad year rejected")
    pg.fill("#name","Tan Wei Ming"); pg.fill("#email","weiming@example.com"); pg.fill("#university","Nanyang Technological University"); pg.fill("#course","Computer Engineering")
    pg.fill("#grad_year","2026"); pg.check("#pdpa"); pg.click("button[type=submit]"); ok(pg,"Your tokens"); print("onboarded", pg.url)
    m=re.search(r"Token balance:\s*(\d+)", pg.inner_text("header")); print("balance", m.group(1) if m else None)
    pg.reload(); m2=re.search(r"Token balance:\s*(\d+)", pg.inner_text("header")); print("balance after reload (idempotent)", m2.group(1))
    pg.screenshot(path=shots+"dashboard.png",full_page=True)
    # mentor booking 30 tokens > 20 -> insufficient
    pg.goto(B+"/mentors"); pg.screenshot(path=shots+"mentors.png",full_page=True)
    pg.goto(B+"/mentors/1"); pg.fill("#topic","Help me prepare for finance analyst interviews please"); pg.fill("#preferred_slot","Sat morning"); pg.click("button[type=submit]")
    ok(pg,"tokens but you have"); print("insufficient tokens handled")
    pg.goto(B+"/mentors/6"); pg.fill("#topic","Public speaking confidence for interviews"); pg.fill("#preferred_slot","Weekday evenings"); pg.click("button[type=submit]")
    ok(pg,"Request sent"); print("booked mentor 6 (20 tokens)")
    # talks
    pg.goto(B+"/talks"); pg.click("button:has-text('Reserve seat') >> nth=0"); ok(pg,"you have 0"); print("talk blocked at 0 tokens")
    # community
    pg.goto(B+"/community"); ok(pg,"more tokens"); print("community gated")
    # resume
    pg.goto(B+"/resume"); pg.fill("#targetRole","Graduate Software Engineer"); pg.fill("#education","Nanyang Technological University\nB.Eng Computer Engineering, 2026")
    pg.fill("#experience","Software Intern, Acme, 2025\nFixed bugs in Java services\nWrote unit tests"); pg.fill("#projects","Chat app\nBuilt with React and Node"); pg.fill("#skills","Java, Python, React")
    pg.click("button[type=submit]"); pg.wait_for_url("**/resume/*"); pg.screenshot(path=shots+"resume.png",full_page=True); print("resume built", pg.url)
    for i in range(4):
        pg.goto(B+"/resume"); pg.click("button[type=submit]"); pg.wait_for_load_state("networkidle")
    pg.goto(B+"/resume"); pg.click("button[type=submit]"); ok(pg,"used all 5"); print("resume limit enforced")
    # Plus: upgrade (demo billing), cap rises to 15, mentor price drops
    pg.goto(B+"/plus"); pg.click("button:has-text('Get Plus')"); ok(pg,"Plus is active"); print("plus activated")
    pg.goto(B+"/resume"); ok(pg,"10 of 15"); pg.click("button[type=submit]"); pg.wait_for_url("**/resume/*"); print("plus resume cap 15 ok")
    pg.goto(B+"/mentors/1"); ok(pg,"Request session for 24 tokens"); print("plus mentor discount ok")
    pg.goto(B+"/pricing"); ok(pg,"For employers"); pg.screenshot(path=shots+"pricing.png",full_page=True)
    # funding
    pg.goto(B+"/funding"); pg.fill("#company_name","Kopi Labs Pte Ltd"); pg.fill("#amount_sgd","50000"); pg.fill("#equity_offered_pct","10"); pg.fill("#collateral_value_sgd","30000")
    pg.fill("#pitch","Kopi Labs builds a point of sale app for hawker stalls that handles PayNow, inventory and daily sales reports, priced at ten dollars a month.")
    pg.fill("#use_of_funds","Hire one developer for six months and onboard the first 100 hawkers."); pg.check("#declaration"); pg.click("button[type=submit]")
    ok(pg,"Application submitted"); pg.screenshot(path=shots+"funding.png",full_page=True); print("funding applied")
    # talent opt-in
    pg.goto(B+"/profile"); pg.fill("#headline","CE grad keen on backend"); pg.fill("#skills","Java, Python"); pg.check("#consent"); pg.click("button[type=submit]"); ok(pg,"can now find"); print("opted in")
    ctx.close()
    # admin
    ctx,pg=login("S7712345H"); pg.fill("#name","Portal Admin"); pg.fill("#email","admin@example.com"); pg.fill("#university","NUS"); pg.fill("#course","Ops"); pg.fill("#grad_year","2026"); pg.check("#pdpa"); pg.click("button[type=submit]")
    pg.goto(B+"/talks"); pg.screenshot(path=shots+"talks.png",full_page=True); pg.click("button:has-text('Reserve seat') >> nth=0"); ok(pg,"Seat reserved"); print("talk reserved by admin user")
    pg.goto(B+"/admin"); ok(pg,"Mentor bookings"); pg.click("button:has-text('Cancel and refund')"); ok(pg,"marked cancelled"); print("admin refund ok")
    pg.screenshot(path=shots+"admin.png",full_page=True)
    pg.goto(B+"/admin/funding"); pg.fill("input[name=decision_note]","Strong traction plan. Offer subject to diligence."); pg.click("button:has-text('Save')"); ok(pg,"updated"); print("funding approved")
    pg.screenshot(path=shots+"admin-funding.png",full_page=True)
    ctx.close()
    # partner
    ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B+"/partners"); pg.fill("#code","demo-partner-2026"); pg.click("button:has-text('Sign in')"); ok(pg,"found")
    print("partner sees:", re.search(r"(\d+) graduates? found", pg.content()).group(1)); ok(pg,"of 10 reveals left")
    assert "Tan Wei Ming" not in pg.inner_text("main"), "starter should not see names before reveal"
    pg.click("button:has-text('Reveal name and contact')"); ok(pg,"Tan Wei Ming"); ok(pg,"9 of 10 reveals left"); print("starter reveal ok")
    pg.click("button:has-text('Upgrade to Pro')"); ok(pg,"Pro is active"); print("employer pro ok")
    pg.screenshot(path=shots+"partner.png",full_page=True)
    pg.goto(B+"/partners"); pg.fill("#email","hr@acme.example"); pg.fill("#organisation","Acme"); pg.click("button:has-text('Subscribe')"); ok(pg,"Subscribed"); print("subscribed")
    ctx.close()
    # grad sees refund + view log + approval
    ctx,pg=login("S9912345A"); pg.goto(B+"/dashboard"); print("refund in ledger:", "Refund" in pg.content(), "approved" in pg.content())
    pg.goto(B+"/profile"); print("view logged:", "Demo Employer" in pg.content())
    pg.set_viewport_size({"width":390,"height":844}); pg.goto(B+"/dashboard"); pg.screenshot(path=shots+"mobile.png",full_page=True)
    br.close()
print("ALL OK")
