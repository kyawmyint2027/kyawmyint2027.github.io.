# kyawmyint.com

Kyaw Myint — Forex Trading ပညာပေးနှင့် နိုင်ငံရေး ပညာပေး ဆိုက် (မြန်မာ / English / 한국어)

## ဖိုင်များ
- `index.html`, `style.css`, `app.js` — ဆိုက် ဒီဇိုင်းနှင့် ကုဒ် (ပြင်စရာ မလို)
- `content/site.json` — ဆိုက်ပေါ်က စာသားအားလုံး၊ ဖုန်း၊ အီးမေးလ်၊ လင့်ခ်များ (ဘာသာ ၃ မျိုး)
- `content/forex.json` — Forex သင်ခန်းစာ/ဆောင်းပါးများ
- `content/politics.json` — နိုင်ငံရေး ဆောင်းပါး/လှုပ်ရှားမှုများ
- `images/` — ဓာတ်ပုံ၊ ဗီဒီယို၊ အသံဖိုင်များ
- `.pages.yml` — Pages CMS (စီမံခန့်ခွဲရေး စာမျက်နှာ) ဆက်တင်
- `CNAME` — kyawmyint.com domain (မဖျက်ပါနှင့်)

## ကုဒ်မရေးဘဲ ပြင်နည်း
1. https://app.pagescms.org ကိုဖွင့်ပြီး GitHub (kyawmyint2027) ဖြင့် Sign in ဝင်ပါ
2. `kyawmyint2027.github.io` repo ကို ရွေးပါ
3. ဘယ်ဘက် menu မှ "Forex သင်ခန်းစာများ" သို့မဟုတ် "နိုင်ငံရေး ..." ကိုနှိပ်ပြီး ပို့စ်အသစ် ထည့်/ပြင်/ဖျက်ပါ
4. "ပြမည်" ခလုတ်ကို ပိတ်ရင် ပို့စ်/ဓာတ်ပုံ/ဗီဒီယို/အသံကို မဖျက်ဘဲ ဖျောက်ထားနိုင်ပါသည်
5. Save နှိပ်ပြီး ၁–၂ မိနစ်အကြာ kyawmyint.com မှာ ပေါ်လာပါမည်

## ဗီဒီယိုနှင့် အသံ
- ဗီဒီယိုရှည်များကို YouTube တွင်တင်ပြီး link ကိုသာ ထည့်ပါ (ဆိုက်ထဲမှာ တိုက်ရိုက်ကြည့်လို့ရပါသည်)
- ဗီဒီယိုတို (mp4) နှင့် အသံဖိုင် (mp3) ကို တိုက်ရိုက်တင်နိုင်သော်လည်း ဖိုင်တစ်ခုလျှင် 25MB အောက် ထားပါ (GitHub ကန့်သတ်ချက်)

## ဝင်ကြည့်သူ စာရင်းအင်း
GoatCounter (https://www.goatcounter.com) တွင် code `kyawmyint` ဖြင့် အခမဲ့ account ဖွင့်ပါ။ Cookie မသုံး၊ ကိုယ်ရေးအချက်အလက် မသိမ်းဘဲ ဝင်ကြည့်သူ အရေအတွက်၊ စာမျက်နှာ၊ နိုင်ငံ၊ ဘယ်ကနေ ရောက်လာသလဲ စသည်တို့ကို ပြပါသည်။

## အကြံပြုစာ form
FormSubmit မှတစ်ဆင့် `content/site.json` ထဲက email (info@kyawmyint.com) သို့ ပို့ပါသည်။

## အဖွဲ့ဝင်စနစ် (ရိုးရိုး / သီးသန့်) — Supabase
Supabase မချိတ်ရသေးခင် "အဖွဲ့ဝင်ရန်" စာမျက်နှာက လျှောက်လွှာကို အီးမေးလ်နဲ့ ပို့ပါသည်။ Login ပါ အဖွဲ့ဝင်စနစ် ဖွင့်ရန်:
1. https://supabase.com မှာ အခမဲ့ account ဖွင့်ပြီး Project အသစ် ဆောက်ပါ (Region: Seoul)
2. SQL Editor ကိုဖွင့်၊ `supabase-setup.sql` ထဲက စာအားလုံးကို ကူးထည့်ပြီး Run နှိပ်ပါ
   (admin အီးမေးလ်က info@kyawmyint.com ဖြစ်ပါသည်။ တခြားအီးမေးလ်နဲ့ ဝင်မယ်ဆိုရင် ဖိုင်ထဲမှာ ပြင်ပါ)
3. Authentication → URL Configuration → Site URL ကို `https://kyawmyint.com` ထားပါ
4. Project Settings → API (Data API) မှ Project URL နှင့် anon public key ကို ကူးပြီး
   `content/site.json` ထဲက `settings.supabase_url` နဲ့ `settings.supabase_anon_key` မှာ ထည့်ပါ
   (anon key က public ဖြစ်လို့ ထည့်လို့ ရပါသည်။ service_role key ကို ဘယ်တော့မှ မထည့်ပါနှင့်)
5. kyawmyint.com → အဖွဲ့ဝင်ရန် → admin အီးမေးလ်ဖြင့် ဝင်ရင် စီမံခန့်ခွဲရေး panel ပေါ်လာပါမည်။
   လျှောက်လွှာတိုင်းကို "ရိုးရိုး လက်ခံ / သီးသန့် လက်ခံ / လက်မခံ" လုပ်နိုင်ပြီး အဖွဲ့ဝင် သီးသန့် ပို့စ်များကို
   "အားလုံး မြင်ရ / သီးသန့်သာ မြင်ရ / ဖျောက်ထား" ခွဲထားနိုင်ပါသည်။

## အွန်လိုင်း အစည်းအဝေး
Admin panel → "အဖွဲ့ဝင် သီးသန့် ပို့စ် အသစ်" → "ဒါက အွန်လိုင်း အစည်းအဝေး ဖြစ်သည်" ကို အမှန်ခြစ်ပြီး ရက်/အချိန် ထည့်ပါ။
Link မထည့်ရင် Jitsi Meet (အခမဲ့၊ အချိန်ကန့်သတ်ချက် မရှိ၊ account မလို) link ကို အလိုအလျောက် ဖန်တီးပေးပါသည်။
ဝင်ခွင့်ရှိသော အဖွဲ့ဝင်များ (အားလုံး သို့မဟုတ် သီးသန့်သာ) ၏ စာမျက်နှာတွင်သာ "အစည်းအဝေး ဝင်ရန်" ခလုတ် ပေါ်ပါသည်။
အစည်းအဝေး စတင်သူ (သင်) ကို Jitsi က Google/GitHub ဖြင့် sign in ဝင်ခိုင်းနိုင်ပါသည်။ Zoom/Google Meet link ကိုလည်း ထည့်နိုင်ပါသည်။

## Live ထုတ်လွှင့်ခြင်း
1. YouTube Studio (သို့) Facebook မှာ ပုံမှန်အတိုင်း Live စပါ (ဖုန်းကနေလည်း ရပါသည်)
2. Pages CMS → "🔴 Live ထုတ်လွှင့်ခြင်း" → Live link ကို ထည့်ပြီး "Live ဖွင့်မည်" ကို ဖွင့်ကာ Save
3. ဆိုက်အပေါ်ဆုံးမှာ အနီရောင် "ယခု တိုက်ရိုက်ထုတ်လွှင့်နေသည်" အပိုင်းနဲ့ YouTube player ပေါ်လာပါမည် (Facebook link ဆိုရင် ခလုတ်သာ)
4. Live ပြီးရင် "Live ဖွင့်မည်" ကို ပြန်ပိတ်ပါ
အဖွဲ့ဝင်သီးသန့် Live အတွက် YouTube မှာ "Unlisted" ထားပြီး admin panel မှာ အဖွဲ့ဝင်ပို့စ်အဖြစ် link ထည့်ပါ။

## Trading Academy (သင်ခန်းစာ) — `courses.html`
Admin ခွင့်ပြုထားသော ကျောင်းသားများသာ ဝင်ကြည့်နိုင်သော သင်ခန်းစာ Portal ဖြစ်ပါသည်။ ပင်မဆိုက် Nav မှ **"သင်ခန်းစာ"** ခလုတ်ဖြင့် သွားနိုင်ပါသည်။

**လုံခြုံရေး:** သင်ခန်းစာ စာသားများကို ဤ (public) repo ထဲ **မထည့်ပါ**။ Google Apps Script က Gmail ကို `Approved` ဖြစ်ကြောင်း စစ်ပြီးမှသာ သင်ခန်းစာများကို ပို့ပေးပါသည်။ ထို့ကြောင့် page source ကိုဖွင့်ကြည့်လည်း သင်ခန်းစာ မတွေ့ရပါ။

ဖိုင်များ:
- `courses.html`, `courses.css`, `courses.js` — Portal (Gate + Login + Request form + Module/Lesson UI)
- `apps-script/Code.gs` — Google Apps Script backend (သင်ခန်းစာ မပါ)
- `Lessons.gs` — သင်ခန်းစာ အားလုံး (Module ၈ ခု + ၈ ပတ် Schedule)။ **Private** ဖိုင်ဖြစ်လို့ repo ထဲ မတင်ပါနဲ့ (`.gitignore` ထဲ ထည့်ထားပါသည်)

ချိတ်ဆက်နည်း (တစ်ကြိမ်သာ):
1. Google Sheet အသစ် ဖွင့်ပါ → Extensions → Apps Script
2. `Code.gs` ကို ကူးထည့်ပါ။ "+" → Script → `Lessons` အမည်ဖြင့် `Lessons.gs` ကို ကူးထည့်ပါ
3. Toolbar မှ `setup` ကို ရွေးပြီး Run နှိပ်ပါ (Permission ခွင့်ပြုပါ) → `Students` tab ပေါ်လာပါမည်
4. Deploy → New deployment → Web app → Execute as: **Me**, Who has access: **Anyone** → Deploy
5. ရလာသော `.../exec` URL ကို `courses.js` ထိပ်ရှိ `APPS_SCRIPT_URL` တွင် ထည့်ပြီး commit လုပ်ပါ

နေ့စဉ် အသုံးပြုနည်း:
- တောင်းခံချက်အသစ်များ `Students` sheet တွင် `Status = Pending` ဖြင့် ရောက်လာပါမည်
- `Status` ကို **Approved** ပြောင်းလိုက်တာနဲ့ ထို Gmail ဖြင့် ချက်ချင်း ဝင်နိုင်ပါပြီ
- `AccessCode` ကော်လံတွင် PIN ထည့်ထားပါက ကျောင်းသားက PIN ပါ ထည့်ရပါမည် (အကြံပြု — Gmail သိရုံဖြင့် မဝင်နိုင်စေရန်)
- ဝင်ခွင့်ပြန်ရုပ်ရန် `Rejected` ပြောင်းပါ (နောက်တစ်ကြိမ် ဖွင့်ချိန်မှစ၍ ပိတ်ပါမည်)
- သင်ခန်းစာ ပြင်ချင်ရင် Apps Script ထဲက `Lessons` ကို ပြင်ပြီး Deploy → Manage deployments → Edit → New version
- Video ထည့်ရန် သင်ခန်းစာထဲတွင် `video: 'https://youtu.be/...'` (Unlisted ရပါသည်)၊ ပုံထည့်ရန် `img: 'https://...'`

Local တွင် စမ်းရန် (Demo / Admin preview): `Lessons.gs` ကို `apps-script/Lessons.gs` အဖြစ် ထားပြီး `courses.js` ထဲက `DEMO_PREVIEW = true` ပြောင်းကာ `python3 -m http.server` ဖြင့် `http://localhost:8000/courses.html` ဖွင့်ပါ။ Live ဆိုက်ပေါ်တွင် ဤ bypass အလုပ်မလုပ်ပါ။ Live ဆိုက်ပေါ်တွင် Admin အနေဖြင့် ကြည့်ရန် Apps Script → Project Settings → Script properties တွင် `ADMIN_EMAILS` နှင့် `ADMIN_PIN` ထည့်ပါ။ `NOTIFY_EMAIL` ထည့်ပါက တောင်းခံချက်အသစ်တိုင်း အီးမေးလ် ရပါမည်။
