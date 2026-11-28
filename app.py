import os, json, time, base64, secrets, hmac, sqlite3, datetime, urllib.request, urllib.error, threading, io
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from http.cookies import SimpleCookie
from PIL import Image
from pathlib import Path
ROOT=Path(__file__).parent
KEY=os.getenv('GOOGLE_VISION_API_KEY','')
PASSWORD=os.getenv('APP_PASSWORD','')
LIMIT=min(950,max(0,int(os.getenv('VISION_MONTHLY_LIMIT','20'))))
DB=os.getenv('OCR_COUNTER_DB',str(ROOT/'usage.sqlite3'))
LOCK=threading.Lock(); SESSIONS=set(); RUN_LOCK=threading.Lock()
Image.MAX_IMAGE_PIXELS=30_000_000

def usage(reserve=False):
    month=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m')
    with LOCK, sqlite3.connect(DB) as c:
        c.execute('CREATE TABLE IF NOT EXISTS usage (month TEXT PRIMARY KEY, n INTEGER NOT NULL)')
        c.execute('BEGIN IMMEDIATE')
        row=c.execute('SELECT n FROM usage WHERE month=?',(month,)).fetchone(); n=row[0] if row else 0
        if reserve:
            if n>=LIMIT: raise ValueError('테스트 사용량 제한에 도달했습니다.')
            n+=1; c.execute('INSERT OR REPLACE INTO usage VALUES (?,?)',(month,n))
        return n

class Handler(BaseHTTPRequestHandler):
    def log_message(self,fmt,*args):
        super().log_message(fmt,*args)
    def send(self,status,body,typ='application/json; charset=utf-8',cookie=None):
        if not isinstance(body,bytes): body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status); self.send_header('Content-Type',typ); self.send_header('Content-Length',str(len(body))); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer')
        if cookie:self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(body)
    def auth(self):
        if not PASSWORD: return False
        try:
            c=SimpleCookie(self.headers.get('Cookie','')); return c['ocr_session'].value in SESSIONS
        except (KeyError,ValueError): return False
    def read_json(self,maxsize):
        n=int(self.headers.get('Content-Length','0'))
        if n<1 or n>maxsize: raise ValueError('요청 크기 제한 초과')
        return json.loads(self.rfile.read(n))
    def do_GET(self):
        if self.path=='/': return self.send(200,(ROOT/'index.html').read_bytes(),'text/html; charset=utf-8')
        if self.path=='/api/status':
            if not self.auth(): return self.send(401,{'error':'로그인이 필요합니다.','configured':bool(PASSWORD)})
            return self.send(200,{'keyConfigured':bool(KEY),'used':usage(),'limit':LIMIT,'durable':False if not os.getenv('OCR_COUNTER_DB') else None})
        self.send(404,{'error':'Not found'})
    def do_POST(self):
        if self.headers.get('Content-Type','').split(';')[0]!='application/json': return self.send(415,{'error':'JSON required'})
        if self.path=='/api/login':
            try:
                p=self.read_json(4096).get('password','')
                if not PASSWORD or not isinstance(p,str) or not hmac.compare_digest(p.encode(),PASSWORD.encode()):
                    time.sleep(.7); return self.send(401,{'error':'비밀번호를 확인하세요. APP_PASSWORD 설정이 필요합니다.'})
                token=secrets.token_urlsafe(32); SESSIONS.add(token)
                secure='; Secure' if os.getenv('RENDER') else ''
                return self.send(200,{'ok':True},cookie=f'ocr_session={token}; Path=/; HttpOnly; SameSite=Strict{secure}')
            except Exception:return self.send(400,{'error':'잘못된 로그인 요청'})
        if self.path!='/api/ocr':return self.send(404,{'error':'Not found'})
        if not self.auth():return self.send(401,{'error':'로그인이 필요합니다.'})
        if not KEY:return self.send(503,{'error':'GOOGLE_VISION_API_KEY가 설정되지 않았습니다.'})
        if not RUN_LOCK.acquire(blocking=False):return self.send(409,{'error':'다른 OCR 요청 실행 중'})
        try:
            data=self.read_json(12_000_000); raw=base64.b64decode(data['image'],validate=True)
            if len(raw)>8_000_000:raise ValueError('이미지 8MB 제한')
            with Image.open(io.BytesIO(raw)) as im:
                if im.width*im.height>25_000_000:raise ValueError('이미지 픽셀 제한')
                im.verify()
            hint=data.get('hint','ja'); hints=[hint] if hint in ('ja','en','ko','zh','zh-Hant') else []
            payload={'requests':[{'image':{'content':base64.b64encode(raw).decode()},'features':[{'type':'DOCUMENT_TEXT_DETECTION'}],'imageContext':{'languageHints':hints}}]}
            used=usage(True); start=time.monotonic()
            req=urllib.request.Request('https://vision.googleapis.com/v1/images:annotate',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json','X-Goog-Api-Key':KEY})
            with urllib.request.urlopen(req,timeout=60) as res: result=json.load(res)['responses'][0]
            if result.get('error'):return self.send(502,{'error':'Vision 오류 코드: '+str(result['error'].get('code','unknown')),'used':used})
            self.send(200,{'result':result,'seconds':round(time.monotonic()-start,2),'used':used,'limit':LIMIT})
        except urllib.error.HTTPError as e:self.send(502,{'error':f'Google Vision HTTP {e.code}. API 활성화, 결제, 키 제한을 확인하세요.','used':usage()})
        except (ValueError,KeyError,TypeError) as e:self.send(400,{'error':str(e)[:200]})
        except Exception:self.send(502,{'error':'인식 실패 또는 시간 초과. 자동 재시도하지 않습니다.','used':usage()})
        finally:RUN_LOCK.release()

if __name__=='__main__': ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT','10000'))),Handler).serve_forever()
