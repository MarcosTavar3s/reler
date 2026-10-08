const {initializeTestEnvironment}=require('@firebase/rules-unit-testing');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const artifacts=path.resolve(__dirname,'../../.artifacts');
require('node:fs').mkdirSync(artifacts,{recursive:true});
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium}=require(process.env.RELER_PLAYWRIGHT_MODULE || 'playwright');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9199';
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8080';
const app=initializeApp({projectId:'demo-reler-ui-tests'}), auth=getAuth(app);
const password='ReLerTeste123!';
async function account(name) {
  const uid='ui-'+randomUUID(), email=uid+'@example.test';
  await auth.createUser({uid,email,password,emailVerified:true,displayName:name});
  const res=await fetch('http://127.0.0.1:9199/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  const data=await res.json();assert.ok(data.idToken, JSON.stringify(data.error));
  const api=async(path,payload)=>{
    const r=await fetch('http://localhost:3004'+path,{method:payload===undefined?'GET':'POST',
      headers:{Authorization:'Bearer '+data.idToken,'Content-Type':'application/json'},
      ...(payload===undefined?{}:{body:JSON.stringify(payload)})});
    const result=await r.json();assert.ok(r.ok,path+': '+JSON.stringify(result));return result;
  };
  await api('/auth/me');return {uid,email,api};
}
const book=async(owner,title)=>(await owner.api('/books',{title,author:'Autor do teste',category:'Literatura Brasileira',
  condition:'bom',location:'UFRN - Biblioteca Central Zila Mamede (BCZM)',exchangePreference:'ambos'})).book;
async function login(page,user) {
  await page.goto('http://localhost:3005');
  await page.locator('input[type=email]').fill(user.email);await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:'Entrar na Plataforma',exact:true}).click();
  await page.getByRole('button',{name:'Trocas & Chat'}).waitFor();
}
async function propose(page,title,kind,offered) {
  await page.getByRole('button',{name:'Explorar & Filtros'}).click();
  await page.getByRole('heading',{name:title,exact:true}).click();
  await page.getByRole('button',{name:'Trocar ou receber doação',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Solicitar livro'});
  if(kind==='doacao') await dialog.getByLabel('Receber doação').check();
  else await dialog.getByLabel('Seu livro oferecido').selectOption(offered.id);
  await dialog.screenshot({path:path.join(artifacts,'ui-proposal-'+kind+'.png')});
  await dialog.getByRole('button',{name:kind==='doacao'?'Solicitar doação':'Propor troca',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
}
async function deliver(a,b,donation) {
  await b.getByRole('button',{name:'Aceitar proposta',exact:true}).click();
  await a.getByRole('button',{name:'Combinar encontro',exact:true}).click();
  await a.locator('input[type=datetime-local]').fill('2030-10-08T15:00');
  await a.getByRole('button',{name:'Propor encontro',exact:true}).click();
  await b.getByRole('button',{name:'Confirmar este encontro',exact:true}).click();
  await a.getByRole('button',{name:'Gerar QR / código',exact:true}).click();
  await b.getByRole('button',{name:'Gerar QR / código',exact:true}).click();
  const ac=await a.locator('p.font-mono').innerText(), bc=await b.locator('p.font-mono').innerText();
  await a.getByLabel('Código do outro leitor').fill(bc);await a.getByLabel('Recebi e conferi o livro combinado.').check();
  await a.getByRole('button',{name:'Confirmar meu recebimento',exact:true}).click();
  await a.getByText(/Você confirmou a entrega/).waitFor();
  await b.getByLabel('Código do outro leitor').fill(ac);
  await b.getByLabel(donation?'Entreguei o livro combinado à outra pessoa.':'Recebi e conferi o livro combinado.').check();
  await b.getByRole('button',{name:donation?'Confirmar que entreguei':'Confirmar meu recebimento',exact:true}).click();
  for(const page of [a,b]) await page.getByRole('heading',{name:donation?'Doação concluída':'Troca concluída',exact:true}).waitFor();
}
(async()=>{
  const rulesEnv=await initializeTestEnvironment({projectId:'demo-reler-ui-tests',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('../firestore.rules','utf8')}});
  let browser;try{browser=await chromium.launch({headless:true});}catch{browser=await chromium.launch({channel:'msedge',headless:true});}
  let a,b;
  try{
    const ua=await account('Leitora A'),ub=await account('Leitor B'),tag=randomUUID().slice(0,8);
    const offered=await book(ua,'Oferecido '+tag),requested=await book(ub,'Troca '+tag),donated=await book(ub,'Doação '+tag);
    const ca=await browser.newContext({viewport:{width:1366,height:900}}),cb=await browser.newContext({viewport:{width:1366,height:900}});
    a=await ca.newPage();b=await cb.newPage();const errors=[];
    for(const page of [a,b])page.on('pageerror',e=>errors.push(e.message));
    await Promise.all([login(a,ua),login(b,ub)]);
    console.log('Login em duas sessões OK');
    await propose(a,requested.title,'troca',offered);
    await b.getByRole('button',{name:'Trocas & Chat'}).click();
    await a.getByRole('textbox',{name:'Mensagem',exact:true}).fill('Mensagem real entre sessões');
    await a.getByRole('button',{name:'Enviar mensagem',exact:true}).click();
    await b.getByText('Mensagem real entre sessões',{exact:false}).waitFor();
    console.log('Chat em tempo real OK');
    await deliver(a,b,false);
    await a.getByRole('button',{name:'4 estrelas',exact:true}).click();await a.getByRole('button',{name:'Enviar avaliação',exact:true}).click();
    await a.getByText('Sua avaliação: 4/5.',{exact:false}).waitFor();
    assert.equal((await ub.api('/auth/me')).user.reputation,4);
    assert.equal((await ua.api('/auth/me')).user.credits,1);assert.equal((await ub.api('/auth/me')).user.credits,1);
    console.log('Troca e avaliação OK');
    await propose(a,donated.title,'doacao');
    await b.locator('nav[aria-label="Suas trocas"] button').filter({hasText:donated.title}).click();
    await deliver(a,b,true);
    await a.getByRole('button',{name:'2 estrelas',exact:true}).click();await a.getByRole('button',{name:'Enviar avaliação',exact:true}).click();
    await a.getByText('Sua avaliação: 2/5.',{exact:false}).waitFor();
    assert.equal((await ua.api('/auth/me')).user.credits,0);assert.equal((await ub.api('/auth/me')).user.credits,2);
    assert.equal((await ub.api('/auth/me')).user.reputation,3);assert.equal((await ub.api('/auth/me')).user.ratingCount,2);
    assert.deepEqual(errors,[]);
    await a.screenshot({path:path.join(artifacts,'ui-smoke-desktop.png'),fullPage:true});await a.setViewportSize({width:390,height:844});
    await a.evaluate(()=>window.scrollTo(0,0));await a.screenshot({path:path.join(artifacts,'ui-smoke-mobile.png'),fullPage:true});
    assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
    await a.getByRole('button',{name:'Voltar aos pedidos',exact:true}).click();
    await a.locator('nav[aria-label="Suas trocas"] button').filter({hasText:donated.title}).click();
    await a.getByRole('heading',{name:'Doação concluída',exact:true}).waitFor();
    await a.getByRole('link',{name:'Ir para conversa'}).click();
    await a.getByRole('heading',{name:'Conversa com Leitor B',exact:true}).waitFor();
    await a.getByText('Entenda como ganhar e usar créditos',{exact:true}).click();
    await a.getByText('Trocar um livro',{exact:true}).waitFor();
    await a.getByRole('button',{name:/Créditos: 0 disponíveis/}).click();
    assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
    const bounds=await a.locator('[data-credit-popover]').boundingBox();
    assert.ok(bounds.x>=0 && bounds.x+bounds.width<=390,'Popover de créditos deve caber na tela');
    await a.screenshot({path:path.join(artifacts,'ui-credits-mobile.png'),fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('PASS: troca, doação, créditos, chat, duas avaliações e média; sem erros React ou overflow mobile.');
  }catch(e){if(a){console.log((await a.locator('body').innerText()).slice(-2400));await a.screenshot({path:path.join(artifacts,'ui-smoke-failure.png'),fullPage:true});}if(b){console.log('Sessão B:',(await b.locator('body').innerText()).slice(-2400));await b.screenshot({path:path.join(artifacts,'ui-smoke-b-failure.png'),fullPage:true});}throw e;}
  finally{await browser.close();await rulesEnv.cleanup();}
})().catch(e=>{console.error(e);process.exitCode=1;});




