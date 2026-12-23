# ภาษาอังกฤษ: หุ้มข้อความไทยที่ "แสดงผล" ในโค้ดด้วย _tx('...') หลัง build_prod (ทำกับ dev/index.html)
#   โหมดไทย _tx() คืนข้อความเดิม → พฤติกรรมเหมือนเดิมทุกไบต์ที่ผู้ใช้เห็น
#   ไม่หุ้ม: ข้อความที่ใช้เทียบค่า (=== !== case), คีย์ของ object, อาร์กิวเมนต์ของ notify(...) (เก็บลงฐานข้อมูลเป็นไทยเสมอ)
#   แจ้งเตือน/ข้อความผิดพลาดจากฐานข้อมูล → แปลตอนแสดงผลด้วย _td() (แทนวลีที่รู้จัก)
#   คำแปลอยู่ใน i18n_en.json  ·  ใช้: python3 i18n.py [--list]
import json,re,sys
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
TH=re.compile('[฀-๿]')

def scan(js):
    """คืนรายการ (start,end,quote,text) ของสตริง ' หรือ " ในโค้ด JS ข้ามคอมเมนต์ / template / regex"""
    out=[];i=0;n=len(js);last=''  # last = ตัวอักษรสำคัญล่าสุด (ไม่ใช่ช่องว่าง) ใช้เดาว่า / คือ regex
    while i<n:
        c=js[i]
        if c in ' \t\r\n':i+=1;continue
        if js.startswith('//',i):
            j=js.find('\n',i);i=n if j<0 else j;continue
        if js.startswith('/*',i):
            i=js.index('*/',i+2)+2;continue
        if c in '\'"`':
            j=i+1
            while js[j]!=c:
                if js[j]=='\\':j+=1
                j+=1
            if c!='`':out.append((i,j+1,c,js[i+1:j]))
            i=j+1;last='a';continue
        if c=='/' and (last=='' or last in '(,=:[!&|?{};+-*%<>~^' or re.search(r'\b(return|typeof|case|in|of)\s*$',js[max(0,i-8):i])):
            j=i+1;cls=False
            while True:
                d=js[j]
                if d=='\\':j+=2;continue
                if d=='[':cls=True
                elif d==']':cls=False
                elif d=='/' and not cls:break
                j+=1
            j+=1
            while j<n and js[j].isalpha():j+=1
            i=j;last='a';continue
        last=c;i+=1
    return out

def calls_ranges(js,name):
    """ช่วงตำแหน่งของอาร์กิวเมนต์ในการเรียก name(...)"""
    r=[]
    for m in re.finditer(r'(?<![\w.])'+name+r'\(',js):
        if js[max(0,m.start()-9):m.start()].endswith('function '):continue
        d=0;j=m.end()-1;q=None
        while True:
            c=js[j]
            if q:
                if c=='\\':j+=1
                elif c==q:q=None
            elif c in '\'"`':q=c
            elif c=='(':d+=1
            elif c==')':
                d-=1
                if d==0:break
            j+=1
        r.append((m.end(),j))
    return r

def classify(js,lits):
    keep=[];wrap=[]
    noti=calls_ranges(js,'notify')
    for (a,b,q,t) in lits:
        if not TH.search(t):continue
        before=js[max(0,a-12):a].rstrip();after=js[b:b+6].lstrip()
        why=None
        if re.search(r'(===|!==|==|!=|\bcase)$',before) or re.match(r'(===|!==|==|!=)',after):why='compare'
        elif re.match(r':',after) and re.search(r'[{,]$',before):why='key'
        elif any(x<=a<y for x,y in noti):why='notify'
        (keep if why else wrap).append((a,b,q,t,why))
    return keep,wrap

# ปุ่ม/เมนูภาษา (อยู่นอกส่วนที่ถูกแปล จึงแสดงชื่อภาษาตามจริงเสมอ)
# เปลี่ยนภาษาทันที ไม่โหลดหน้าใหม่ (ไม่หลุดล็อกอิน): แปลค่าคงที่ที่คำนวณไว้ตอนเปิดแอปใหม่ (relocalize) แล้ววาดหน้าจอใหม่
LANGJS=r"""function setLang(l,noSave,keepMenu){if(l===LANG)return;LANG=l;if(!noSave){if(typeof prefSave==='function')prefSave('lang',l);else try{localStorage.setItem('wc-lang',l);}catch(e){}}
  document.documentElement.lang=l;var nv=document.getElementById('nav');if(nv)nv.setAttribute('aria-label',l==='en'?'Menu':'เมนู');
  var keep={};document.querySelectorAll('input[id],select[id],textarea[id]').forEach(function(x){if(x.type!=='file')keep[x.id]=[x.type,x.type==='checkbox'||x.type==='radio'?x.checked:x.value];});
  relocalize();themeOpen=!!keepMenu&&themeOpen;bellOpen=false;renderAll();
  Object.keys(keep).forEach(function(id){var x=document.getElementById(id);if(!x||x.type!==keep[id][0])return;if(x.type==='checkbox'||x.type==='radio')x.checked=keep[id][1];else if(x.value!==keep[id][1]){x.value=keep[id][1];}});
  var f=document.querySelector((themeOpen?'.thpop ':'')+'[data-act="lang-set"]');if(f&&f.focus)try{f.focus({preventScroll:true});}catch(e){}}
function langBtn(){var en=LANG==='en';return '<button class="iconbtn langbtn" data-act="lang-set" data-l="'+(en?'th':'en')+'" lang="'+(en?'th':'en')+'" aria-label="'+(en?'เปลี่ยนเป็นภาษาไทย':'Switch to English')+'" title="'+(en?'ภาษาไทย':'English')+'">'+(en?'ไทย':'EN')+'</button>';}
function langRow(){var en=LANG==='en';return '<button type="button" class="swrow langsw" role="switch" aria-checked="'+en+'" data-act="lang-set" data-l="'+(en?'th':'en')+'" aria-label="'+(en?'Language: English (switch to Thai)':'ภาษา: ไทย (เปลี่ยนเป็นอังกฤษ)')+'"><span>'+(en?'Language':'ภาษา')+'</span><span class="lsw"><span lang="th"'+(en?'':' class="on"')+'>ไทย</span><span class="sw'+(en?' on':'')+'"><i></i></span><span lang="en"'+(en?' class="on"':'')+'>EN</span></span></button>';}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="lang-set"]');if(b){e.stopPropagation();var l=b.getAttribute('data-l');if(l!==LANG){var inMenu=!!b.closest('.thpop');if(inMenu&&typeof gearRevert==='function')gearRevert();setLang(l,false,inMenu);}}},true);
if(LANG==='en'){var nv0=document.getElementById('nav');if(nv0)nv0.setAttribute('aria-label','Menu');}
"""
CSS=".langopts{grid-template-columns:1fr 1fr}.langbtn{font-weight:700;font-size:13px;width:auto;min-width:40px;padding:0 10px}\n"
def rhs(js,name):
    """ข้อความด้านขวาของ var NAME=... (จนถึง , หรือ ; ที่ระดับนอกสุด)"""
    m=re.search(r'\bvar '+name+'=',js);assert m,name
    i=m.end();d=0;q=None;j=i
    while True:
        c=js[j]
        if q:
            if c=='\\':j+=1
            elif c==q:q=None
        elif c in '\'"':q=c
        elif c in '([{':d+=1
        elif c in ')]}':d-=1
        elif c in ',;\n' and d==0:break
        j+=1
    return js[i:j]
def reloc(js):
    """ค่าคงที่ที่แปลครั้งเดียวตอนเปิดแอป → ฟังก์ชันแปลใหม่ตอนเปลี่ยนภาษา (คงตัวแปรเดิม ไม่สร้างใหม่)"""
    out=['function relocalize(){']
    for a in ['DOW_TH','DOW_S','SET_TABS','SET_SECS','THEMES','CBASE','DASH_PRESETS','BK_TABLES']:
        r=rhs(js,a);assert r.startswith('[') and r.endswith(']');out.append(a+'.splice.apply('+a+',[0,'+a+'.length].concat('+r+'));')
    for o in ['LEAVE_TH','LEAVE_ST','DSTATE','SET_META','SET_SHORT']:
        r=rhs(js,o);assert r.startswith('{') and r.endswith('}');out.append('Object.assign('+o+','+r+');')
    out.append('PW_RULE='+rhs(js,'PW_RULE')+';')
    out.append("(function(t){Object.keys(t).forEach(function(k){TEAMS[k].name=t[k].name;TEAMS[k].dayText=t[k].dayText;});})("+rhs(js,'TEAMS')+");")
    out.append('}')
    return '\n'.join(out)+'\n'
def main():
    h=open(S+'index.html',encoding='utf-8').read()
    i=h.index("<script>\n(function(){\n'use strict';\n")+len("<script>\n(function(){\n'use strict';\n")
    j=h.index('</script>',i)
    js=h[i:j]
    def rep(x,y,count=1):
        nonlocal js
        n=js.count(x);assert n==count,(n,x[:90]);js=js.replace(x,y)
    # วันที่ตามภาษา (อังกฤษ = ค.ศ.)
    rep("toLocaleDateString('th-TH',","toLocaleDateString(LANG==='en'?'en-GB':'th-TH',")
    # ข้อความผิดพลาดจากฐานข้อมูล / แจ้งเตือน → แปลตอนแสดงผล (ข้อมูลในฐานข้อมูลยังเป็นไทย)
    rep("  return m;\n}\nasync function adminFn(","  return _td(m);\n}\nasync function adminFn(")
    rep("esc(n.title)+'</b><span class=\"pre\">'+esc(n.body)","esc(_td(n.title))+'</b><span class=\"pre\">'+esc(_td(n.body))")
    rep("toast(n.title,n.body,n.kind,n.id);","toast(_td(n.title),_td(n.body),n.kind,n.id);")
    rep("new Notification(n.title,{body:n.body})","new Notification(_td(n.title),{body:_td(n.body)})")
    lits=scan(js)
    keep,wrap=classify(js,lits)
    D=json.load(open(S+'i18n_en.json',encoding='utf-8'))
    if '--list' in sys.argv:
        seen=set()
        for a,b,q,t,w in wrap:
            if t not in seen:seen.add(t);print('W',json.dumps(t,ensure_ascii=False))
        for a,b,q,t,w in keep:print('K',w,json.dumps(t,ensure_ascii=False))
        return
    # ชนกัน: ข้อความเดียวกันทั้งถูกเทียบค่าและถูกแปล → อาจเทียบไม่ตรงในโหมดอังกฤษ
    cmp_=set(t for a,b,q,t,w in keep if w=='compare');clash=sorted(set(t for a,b,q,t,w in wrap if t in cmp_))
    allowed=set(D.get('__clash_ok__',[]))
    bad=[c for c in clash if c not in allowed]
    assert not bad,('ข้อความที่ทั้งเทียบค่าและแปล ต้องตรวจเอง แล้วใส่ใน __clash_ok__',bad)
    miss=sorted(set(t for a,b,q,t,w in wrap if t not in D))
    assert not miss,('ยังไม่มีคำแปล %d ข้อความ'%len(miss),miss[:20])
    for a,b,q,t,w in sorted(wrap,reverse=True):
        js=js[:a]+'_tx('+js[a:b]+')'+js[b:]
    EN={k:v for k,v in D.items() if not k.startswith('__')}
    frag=D.get('__data__',{})  # แจ้งเตือน/ข้อความผิดพลาดที่มาจากฐานข้อมูล
    head=("var LANG=(function(){try{var u=localStorage.getItem('wc-last-uid'),c=u&&JSON.parse(localStorage.getItem('wc-u-'+u)||'null');if(c&&(c.lang==='en'||c.lang==='th'))return c.lang;return localStorage.getItem('wc-lang')==='en'?'en':'th';}catch(e){return 'th';}})();\n"
          "var EN="+json.dumps(EN,ensure_ascii=False)+";\n"
          "var EN_D="+json.dumps(frag,ensure_ascii=False)+";\n"
          "var EN_DK=Object.keys(EN_D).sort(function(a,b){return b.length-a.length;});\n"
          "function _tx(s){return LANG==='en'&&Object.prototype.hasOwnProperty.call(EN,s)?EN[s]:s;}\n"
          "function _td(s){if(LANG!=='en'||!s)return s;s=String(s);EN_DK.forEach(function(k){if(s.indexOf(k)>=0)s=s.split(k).join(EN_D[k]);});return s;}\n"
          "if(LANG==='en')document.documentElement.lang='en';\n"+LANGJS+reloc(js))
    h=h[:i]+head+js+h[j:]
    assert h.count('</style>')>=1;h=h.replace('</style>',CSS+'</style>',1)
    open(S+'index.html','w',encoding='utf-8').write(h)
    print('i18n ok · แปล %d จุด · คงไทย %d จุด'%(len(wrap),len(keep)))
if __name__=='__main__':main()
