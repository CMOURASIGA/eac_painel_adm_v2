import React,{useMemo,useState} from 'react';
import qrcode from 'qrcode-generator';

export type PublicArtFormat='feed'|'story'|'square'|'whatsapp';
export type PublicArtStyle='colagem'|'clean'|'destaque';
export type PublicArtKind='mes'|'semana'|'evento';
type E={id:string;atividade:string;inicio:string;termino?:string;local?:string;origem:'EAC'|'GOOGLE_EAC'};
type Props={month:string;year:number;events:E[];format:PublicArtFormat;style:PublicArtStyle;kind:PublicArtKind;calendarUrl:string};

/* ------------------------------------------------------------------ */
/* ASSETS: tudo hospedado no próprio projeto (pasta public/).          */
/* Veja o arquivo LEIA-ME-ASSETS.md para a lista e as medidas.         */
/* ------------------------------------------------------------------ */
export const ART_ASSETS={
  seal:'https://i.imgur.com/c5XQ7TW.jpg',               // selo redondo "Encontro de Adolescentes com Cristo" (PNG transparente)
  photo:'https://i.imgur.com/q3XYZYq.jpg',   // foto dos jovens já em duotone azul (o html2canvas NÃO aplica filtros CSS)
};
const FONT_BASE='/assets/eac/fonts';
const FONT_CSS=`
@font-face{font-family:'Permanent Marker';src:url('${FONT_BASE}/PermanentMarker-Regular.woff2') format('woff2');font-weight:400;font-display:block}
@font-face{font-family:'Archivo Black';src:url('${FONT_BASE}/ArchivoBlack-Regular.woff2') format('woff2');font-weight:400;font-display:block}
@font-face{font-family:'Nunito';src:url('${FONT_BASE}/Nunito-ExtraBold.woff2') format('woff2');font-weight:800;font-display:block}
@font-face{font-family:'Nunito';src:url('${FONT_BASE}/Nunito-Black.woff2') format('woff2');font-weight:900;font-display:block}`;
const FONT_DISPLAY="'Permanent Marker','Marker Felt',cursive";
const FONT_BLOCK="'Archivo Black',Impact,'Arial Black',sans-serif";
const FONT_BODY="'Nunito','Arial Rounded MT Bold',Arial,sans-serif";

const C={navy:'#0b2a5b',navy2:'#071c40',blue:'#0a47a0',red:'#e8283c',green:'#0b8f68',yellow:'#ffc928',tan:'#e9c18a',kraft:'#b98a5b',paper:'#f6f1e6'};
const CARD_COLORS=[{bg:C.red,fg:'#fff'},{bg:C.blue,fg:'#fff'},{bg:C.green,fg:'#fff'},{bg:C.yellow,fg:C.navy}];

/* Dimensões e quantidade de eventos por formato (exportadas para a prévia). */
export const ART_SIZE:Record<PublicArtFormat,{w:number;h:number;limit:number;card:number;k:number;wide?:boolean}>={
  feed:{w:1080,h:1350,limit:6,card:112,k:1},
  story:{w:1080,h:1920,limit:8,card:120,k:1},
  square:{w:1080,h:1080,limit:3,card:92,k:0.8},
  whatsapp:{w:1200,h:675,limit:4,card:108,k:1,wide:true},
};

const THEME={
  colagem:{bg:C.kraft,torn:true,head:C.paper,title:C.navy,titleText:'#fff',accent:C.tan,foot:C.navy,photo:true},
  clean:{bg:'#eef3fb',torn:false,head:'#ffffff',title:C.navy,titleText:'#fff',accent:C.yellow,foot:C.navy,photo:false},
  destaque:{bg:C.navy2,torn:true,head:C.paper,title:C.yellow,titleText:C.navy,accent:C.red,foot:'#12408f',photo:true},
};

/* Formas "rasgadas" em SVG (o html2canvas não suporta clip-path). */
const RECT='0,0 100,0 100,100 0,100';
const P_PAPER='0,0 100,0 100,88 96,93 91,87 85,94 78,88 70,95 62,89 54,94 45,88 36,95 28,89 19,94 10,88 4,93 0,89';
const P_BRUSH='0,12 4,3 12,8 24,1 38,7 52,0 66,6 80,1 92,6 100,2 99,35 100,62 98,92 90,100 76,95 60,100 42,94 26,100 10,95 2,100 0,70 1,40';
const P_STRIP='1,10 8,2 22,8 40,1 60,7 80,0 97,6 100,30 98,60 100,90 88,98 70,92 50,100 30,93 10,99 0,85 2,55 0,30';
const P_FOOT='0,6 6,0 20,5 40,0 62,5 84,0 100,4 100,94 92,100 70,95 48,100 26,95 8,100 0,94';

const Torn=({fill,points}:{fill:string;points:string})=>
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{position:'absolute',left:0,top:0,width:'100%',height:'100%'}}><polygon points={points} fill={fill}/></svg>;

/* Ícones em SVG inline (sem assets externos). */
type IconName='group'|'people'|'crown'|'cross'|'calendar'|'megaphone'|'link'|'clock'|'pin'|'heart';
const ICONS:Record<IconName,React.ReactNode>={
  group:<><circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M6.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5M2 18c0-2 1.3-3.6 3-4M22 18c0-2-1.3-3.6-3-4"/></>,
  people:<><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 14.5c3 0 5 2 5 5"/></>,
  crown:<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z"/>,
  cross:<path d="M12 3v18M6 9h12"/>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></>,
  megaphone:<path d="M3 10v4h3l8 4V6L6 10H3zM17 9a4 4 0 010 6M6 14l1.5 6"/>,
  link:<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  pin:<><path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></>,
  heart:<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>,
};
const Icon=({name,size,color,stroke=2}:{name:IconName;size:number;color:string;stroke?:number})=>
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>;

/* Ícone de cada atividade, escolhido pelo nome. */
const iconFor=(name:string):IconName=>{
  const n=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/pos.?encontro/.test(n))return 'group';
  if(/nossa senhora|maria|aparecida/.test(n))return 'crown';
  if(/joao paulo|missa|celebra|cruz|retiro|adora|ora[cç]/.test(n))return 'cross';
  if(/reuniao|equipe|coorden|forma[cç]/.test(n))return 'people';
  return 'calendar';
};

/* Imagem que some se o arquivo não existir (evita ícone quebrado no PNG). */
function Img({src,style,alt=''}:{src:string;style?:React.CSSProperties;alt?:string}){
  const [bad,setBad]=useState(false);
  return bad?null:<img src={src} alt={alt} crossOrigin="anonymous" onError={()=>setBad(true)} style={style}/>;
}

/* Chame antes do html2canvas: espera fontes e imagens do elemento. */
export async function waitForArtAssets(root:HTMLElement){
  const faces=['400 40px "Permanent Marker"','400 40px "Archivo Black"','800 40px "Nunito"','900 40px "Nunito"'];
  await Promise.all(faces.map(f=>document.fonts.load(f).catch(()=>[])));
  await document.fonts.ready;
  await Promise.all(Array.from(root.querySelectorAll('img')).map(img=>img.complete?Promise.resolve():new Promise<void>(r=>{img.onload=()=>r();img.onerror=()=>r()})));
  await Promise.all(Array.from(root.querySelectorAll('img')).map(img=>img.decode?img.decode().catch(()=>undefined):undefined));
}

const clock=(v:string)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}).format(new Date(v));
const dayOf=(v:string)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit'}).format(new Date(v));
const weekDay=(v:string)=>{
  const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short'}).format(new Date(v));
  return ({Sun:'DOM.',Mon:'SEG.',Tue:'TER.',Wed:'QUA.',Thu:'QUI.',Fri:'SEX.',Sat:'SÁB.'} as Record<string,string>)[day]||day;
};
const eventTime=(e:E)=>{
  const start=clock(e.inicio);
  const end=e.termino?clock(e.termino):undefined;
  return end&&end!==start?start+' às '+end:start;
};

/* Independent text boxes prevent baseline overlap during PNG capture. */
function DateBadge({e,h,width,bg,fg}:{e:E;h:number;width:number;bg:string;fg:string}){
  return <div style={{position:'relative',height:h,width,flexShrink:0,background:bg,color:fg,overflow:'hidden',boxSizing:'border-box',textAlign:'center'}}>
    <span style={{position:'absolute',left:0,right:0,top:h*.08,height:h*.48,lineHeight:`${h*.48}px`,fontFamily:FONT_BODY,fontWeight:900,fontSize:h*.42,whiteSpace:'nowrap'}}>{dayOf(e.inicio)}</span>
    <span style={{position:'absolute',left:0,right:0,top:h*.64,height:h*.23,lineHeight:`${h*.23}px`,fontFamily:FONT_BODY,fontWeight:900,fontSize:h*.17,whiteSpace:'nowrap'}}>{weekDay(e.inicio)}</span>
  </div>;
}
const normalizeEventTitle=(value:string)=>value.replace(/p[oó]s[-\s]?encontro/gi,'Pós-encontro');

function Card({e,i,h,big}:{e:E;i:number;h:number;big?:boolean}){
  const col=CARD_COLORS[i%4];
  return <section style={{display:'flex',height:h,flexShrink:0,background:'#fffefa',borderRadius:18,overflow:'hidden',boxShadow:'0 5px 14px rgba(10,30,70,.12)'}}>
    <DateBadge e={e} h={h} width={h*1.08} bg={col.bg} fg={col.fg}/>
    <div style={{flex:1,minWidth:0,padding:'0 28px',display:'flex',flexDirection:'column',justifyContent:'center',gap:big?14:8,color:C.navy}}>
      <strong style={{fontWeight:900,fontSize:big?40:h*.26,lineHeight:1.1,overflowWrap:'anywhere'}}>{normalizeEventTitle(e.atividade)}</strong>
      <span style={{display:'flex',alignItems:'center',gap:10,fontWeight:800,fontSize:big?27:h*.19}}>
        <Icon name="clock" size={big?34:h*.25} color={C.navy}/>{eventTime(e)}
      </span>
      {big&&<span style={{display:'flex',alignItems:'center',gap:10,fontWeight:800,fontSize:30}}><Icon name="pin" size={30} color={C.navy}/>{e.local||'Local a confirmar'}</span>}
    </div>
    <div style={{display:'flex',alignItems:'center',paddingRight:big?40:24}}><div style={{width:big?90:h*.72,height:big?90:h*.72,borderRadius:'50%',background:[ '#ffeaec','#e6efff','#e1f7ec','#fff4ce'][i%4],display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name={iconFor(e.atividade)} size={big?60:h*.4} color={C.navy} stroke={1.8}/></div></div>
  </section>;
}

export default function PublicAgendaArt({month,year,events,format,style,kind,calendarUrl}:Props){
  const t=THEME[style];
  const S=ART_SIZE[format];
  const compact=format==='square';
  const k=S.k;
  const limit=kind==='evento'?1:S.limit;
  const entries=events.slice(0,limit);
  const extra=Math.max(0,events.length-entries.length);
  const qrData=useMemo(()=>{const qr=qrcode(0,'M');qr.addData(calendarUrl);qr.make();return qr.createDataURL(8,2)},[calendarUrl]);
  const shownUrl=calendarUrl.replace(/^https?:\/\//,'').replace(/\/$/,'');
  const displayUrl=shownUrl.length>40?'ESCANEIE O QR CODE':shownUrl;
  const [line1,line2]=kind==='mes'?['AGENDA','EAC']:kind==='semana'?['SEMANA','NO EAC']:['NÃO','PERCA!'];
  const shape=(p:string)=>t.torn?p:RECT;
  const showPhoto=t.photo;
  const photoH=S.wide?'50%':'28%';

  const photo=showPhoto?<>
    <Img src={ART_ASSETS.photo} style={{position:'absolute',right:0,bottom:0,width:S.wide?'30%':'37%',height:photoH,objectFit:'contain',objectPosition:'right bottom',zIndex:3,pointerEvents:'none'}}/>

  </>:null;

  const wordmark=(size:number)=><div style={{color:C.navy,minWidth:0,overflow:'visible'}}>
    <div style={{fontFamily:FONT_BLOCK,fontSize:size*.72,lineHeight:1.12,letterSpacing:0}}>EAC</div>
    <div style={{fontFamily:FONT_BLOCK,fontSize:size*.16,lineHeight:1.25,marginTop:12}}>PORCIÚNCULA<br/>DE SANT'ANNA</div>
  </div>;

  const seal=(size:number)=><Img src={ART_ASSETS.seal} alt="Selo oficial do EAC" style={{width:size,height:size,objectFit:'contain',flexShrink:0}}/>;

  const urlPill=(size:number)=><div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,background:'#fff',borderRadius:999,padding:`${size*.5}px ${size*.8}px`,color:C.navy,fontWeight:900,fontSize:size,textAlign:'center',maxWidth:360}}>
    {displayUrl}
  </div>;

  const banner=(big:boolean)=><div style={{position:'relative',alignSelf:'flex-start',transform:'rotate(-1.5deg)',width:big?620:570,boxSizing:'border-box',padding:big?'26px 44px 26px 34px':'18px 28px 18px 22px'}}>
    <Torn fill={C.yellow} points={shape(P_STRIP)}/>
    <div style={{position:'relative',display:'flex',alignItems:'center',gap:big?22:14,color:C.navy}}>
      <Icon name="megaphone" size={big?78:52} color={C.navy} stroke={1.8}/>
      <div><div style={{fontFamily:FONT_DISPLAY,fontSize:big?56:33,lineHeight:1.12}}>Fique ligado!</div>
      <div style={{fontWeight:900,fontSize:big?24:14,marginTop:9,lineHeight:1.2,whiteSpace:'nowrap'}}>NOVOS EVENTOS PODEM ENTRAR NA AGENDA!</div></div>
    </div>
  </div>;

  const emptyCard=<p style={{margin:0,background:'#fffdf8',borderRadius:14,padding:28,fontWeight:900,fontSize:32,color:C.navy}}>Fique ligado! Novos eventos serão divulgados em breve.</p>;

  const root:React.CSSProperties={width:S.w,height:S.h,position:'relative',overflow:'hidden',background:t.bg,fontFamily:FONT_BODY,color:C.navy,display:'flex',flexDirection:'column',boxSizing:'border-box'};

  /* Monthly feed: approved youthful collage, with live events and original assets. */
  if(format==='feed'&&style==='colagem'&&kind==='mes'){
    const colors=[C.red,C.blue,C.green,C.yellow];
    const h=entries.length<=2?150:entries.length===3?122:entries.length===4?102:entries.length===5?86:70;
    const gap=entries.length<=2?24:entries.length<=4?16:10;
    const areaHeight=490;
    const first=450+Math.max(0,(areaHeight-(entries.length*(h+6)+Math.max(0,entries.length-1)*gap))/2);
    return <div style={{...root,background:'#f8f1e4'}}>
      <style>{FONT_CSS}</style>
      <svg width="1080" height="1350" style={{position:'absolute',inset:0,pointerEvents:'none'}} aria-hidden="true"><defs><pattern id="eacPaperDots" width="29" height="31" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r=".8" fill="#927c58" opacity=".15"/><circle cx="19" cy="23" r=".65" fill="#927c58" opacity=".12"/></pattern></defs><rect width="1080" height="1350" fill="url(#eacPaperDots)"/></svg>
      <div style={{position:'absolute',left:48,top:38}}>{wordmark(102)}</div>
      <div style={{position:'absolute',top:24,right:36}}>{seal(145)}</div>
      <div style={{position:'absolute',left:350,top:34,width:380,height:124,transform:'rotate(-3deg)',textAlign:'center'}}>
        <Torn fill={C.yellow} points={P_STRIP}/>
        <div style={{position:'relative',paddingTop:18,fontWeight:900,fontSize:34,lineHeight:1.2}}>Viva o EAC!<div style={{fontSize:25}}>Faça acontecer!</div></div>
      </div>
      <div style={{position:'absolute',left:0,top:172,width:1080,height:272}}>
        <Torn fill={C.navy} points={P_BRUSH}/>
        <div style={{position:'absolute',left:110,top:37,color:C.yellow,transform:'rotate(-12deg)'}}><Icon name="crown" size={58} color={C.yellow}/></div>
        <div style={{position:'absolute',left:170,right:110,top:22,textAlign:'center',fontFamily:'Arial,sans-serif',fontWeight:800,fontSize:84,lineHeight:'112px',letterSpacing:-2,color:'#fff'}}>AGENDA <span style={{color:C.yellow}}>EAC</span></div>
        <div style={{position:'absolute',left:250,top:145,width:580,height:82,textAlign:'center'}}>
          <Torn fill="#9bc5f4" points={P_STRIP}/>
          <div style={{position:'relative',fontFamily:'Arial,sans-serif',fontWeight:800,fontSize:43,lineHeight:'76px'}}>{month.toUpperCase()} <span style={{color:C.navy,background:C.yellow,padding:'0 9px'}}>{year}</span></div>
        </div>
      </div>
      <svg width="90" height="75" viewBox="0 0 90 75" style={{position:'absolute',right:12,top:360}}><path d="M24 12l-9 18M43 14l4 23M64 8l14 15" stroke={C.yellow} strokeWidth="7" strokeLinecap="round" fill="none"/></svg>
      {entries.map((e,i)=>{
        const fg=i%4===3?C.navy:'#fff';
        const title=normalizeEventTitle(e.atividade);
        const match=title.match(/^([^|]+)\s*\|\s*(.+)$/);
        const label=match?.[1].trim();
        const name=match?.[2]||title;
        const compact=entries.length>=5;
        return <div key={e.id} style={{position:'absolute',left:48,top:first+i*(h+6+gap),width:984,height:h+6,display:'flex',borderRadius:28,overflow:'hidden',background:'#fffefa',border:'2px solid #e6c76b',boxSizing:'border-box'}}>
          <DateBadge e={e} h={h} width={h*1.28} bg={colors[i%4]} fg={fg}/>
          <div style={{flex:1,minWidth:0,position:'relative',height:h,color:C.navy,background:'#fffefa',fontFamily:'Arial,sans-serif'}}>
            {label&&<div style={{position:'absolute',left:26,right:12,top:h*.09,height:h*.20,lineHeight:`${h*.20}px`,fontSize:compact?15:18,fontWeight:700,color:'#2864a3',whiteSpace:'nowrap'}}>{label}</div>}
            <div style={{position:'absolute',left:26,right:12,top:label?h*.29:h*.17,height:h*.32,lineHeight:`${h*.32}px`,fontWeight:700,fontSize:Math.min(h*.29,compact?26:36,Math.floor(1240/Math.max(34,name.length))),whiteSpace:'nowrap'}}>{name}</div>
            <div style={{position:'absolute',left:26,right:12,top:h*.65,height:h*.24,lineHeight:`${h*.24}px`,fontWeight:600,color:'#344b68',fontSize:Math.min(h*.21,25),whiteSpace:'nowrap'}}>
              <span style={{position:'absolute',left:0,top:h*.025,width:h*.21,height:h*.22}}><Icon name="clock" size={h*.19} color='#344b68'/></span>
              <span style={{position:'absolute',left:h*.27,top:0,height:h*.24,lineHeight:`${h*.24}px`}}>{eventTime(e)}</span>
            </div>
          </div>
          <div style={{width:120,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
            <div style={{height:h*.66,width:h*.66,borderRadius:'50%',background:['#ffeaec','#e6efff','#e1f7ec','#fff4ce'][i%4],display:'flex',alignItems:'center',justifyContent:'center'}}>
              <Icon name={iconFor(e.atividade)} size={h*.42} color={colors[i%4===3?1:i%4]}/>
            </div>
          </div>
        </div>;
      })}
      {entries.length===0&&<div style={{position:'absolute',top:590,left:100,right:100,textAlign:'center',fontSize:42,fontWeight:900}}>Novos eventos serão divulgados em breve!</div>}
      {extra>0&&<div style={{position:'absolute',top:918,right:48,fontSize:20,color:C.navy,fontWeight:900}}>+{extra} eventos no calendário completo</div>}
      <div style={{position:'absolute',left:56,top:967,width:530,height:65,transform:'rotate(-1deg)',textAlign:'center'}}>
        <Torn fill={C.yellow} points={P_STRIP}/>
        <div style={{position:'relative',paddingTop:12,fontWeight:800,fontSize:27,lineHeight:'35px'}}>Tem mais coisa vindo por aí!</div>
      </div>
      <svg width="160" height="80" viewBox="0 0 160 80" style={{position:'absolute',left:590,top:961}}><path d="M5 15 Q75 0 100 58 M81 48L100 58L111 39" stroke={C.navy} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d="M126 27c-16-18-28 4 0 23 28-19 16-41 0-23z" stroke={C.red} strokeWidth="4" fill="none"/></svg>
      <div style={{position:'absolute',left:0,top:1045,width:1080,height:305}}><Torn fill={C.navy} points={P_FOOT}/></div>
      <img src={qrData} alt="QR Code da agenda pública" style={{position:'absolute',left:48,top:1090,width:190,height:190,padding:8,background:'#fff',borderRadius:14,boxSizing:'border-box'}}/>
      <div style={{position:'absolute',left:258,top:1080,width:400,color:'#fff'}}>
        <div style={{fontFamily:FONT_DISPLAY,fontSize:34,lineHeight:1.2}}>Já salva a data<br/>e chama a galera!</div>
        <div style={{fontSize:20,fontWeight:800,marginTop:14}}>Acesse o calendário completo:</div>
        <div style={{background:C.yellow,color:C.navy,borderRadius:26,textAlign:'center',fontWeight:900,fontSize:20,padding:'9px 6px',marginTop:12,width:350}}>ESCANEIE O QR CODE</div>
      </div>
      <div style={{position:'absolute',right:0,bottom:0,width:410,height:420,zIndex:3,pointerEvents:'none',overflow:'hidden'}}>
        <Img src="/assets/eac/eac_avatar_transparente.png" alt="Adolescente do EAC" style={{position:'absolute',right:0,bottom:0,width:410,height:420,objectFit:'contain',objectPosition:'right bottom'}}/>
      </div>
      <div style={{position:'absolute',bottom:0,left:0,width:1080,height:20,zIndex:5}}><Torn fill={C.yellow} points={P_BRUSH}/></div>
    </div>;
  }

  /* ---------------- Layout horizontal (WhatsApp 1200×675) ---------------- */
  if(S.wide){
    return <div style={{...root,padding:28,gap:14}}>
      <style>{FONT_CSS}</style>{photo}
      <div style={{position:'relative',zIndex:2,display:'flex',alignItems:'center',gap:22,height:150,flexShrink:0}}>
        <div style={{position:'relative',padding:'12px 26px',background:'transparent'}}>
          <Torn fill={t.head} points={shape(P_STRIP)}/><div style={{position:'relative'}}>{wordmark(70)}</div>
        </div>
        <div style={{position:'relative',flex:1,textAlign:'center',padding:'16px 24px',transform:'rotate(-1deg)'}}>
          <Torn fill={t.title} points={shape(P_BRUSH)}/>
          <div style={{position:'relative',color:t.titleText}}>
            <div style={{fontFamily:FONT_DISPLAY,fontSize:62,lineHeight:1}}>{line1} <span style={{color:t.accent}}>{line2}</span></div>
            <div style={{fontFamily:FONT_BLOCK,fontSize:30,marginTop:4}}>{month.toUpperCase()} <span style={{color:t.accent}}>{year}</span></div>
          </div>
        </div>
        {seal(132)}
      </div>
      <div style={{position:'relative',zIndex:2,flex:1,minHeight:0,display:'grid',gridTemplateColumns:kind==='evento'||entries.length<2?'1fr':'1fr 1fr',gap:14,alignContent:'center'}}>
        {entries.map((e,i)=><Card key={e.id} e={e} i={i} h={S.card} big={false}/>)}
        {entries.length===0&&emptyCard}
      </div>
      <div style={{position:'relative',zIndex:2,display:'flex',alignItems:'center',gap:22,flexShrink:0}}>
        {banner(false)}
        <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'flex-end',gap:8,color:'#fff'}}>
          {extra>0&&<span style={{fontWeight:900,fontSize:18}}>+{extra} {extra===1?'evento':'eventos'} no calendário completo</span>}
          <span style={{fontWeight:900,fontSize:16}}>ACESSE O CALENDÁRIO COMPLETO</span>
          {urlPill(20)}
        </div>
        <img src={qrData} alt="QR Code da agenda pública" style={{width:104,height:104,background:'#fff',padding:6,borderRadius:8,flexShrink:0}}/>
      </div>
    </div>;
  }

  /* ---------------- Layout vertical (feed, story, quadrado) ---------------- */
  const m=48;
  return <div style={root}>
    <style>{FONT_CSS}</style>{photo}

    <header style={{position:'relative',zIndex:2,padding:`${24*k}px ${m}px ${34*k}px`,flexShrink:0}}>
      <Torn fill={t.head} points={shape(P_PAPER)}/>
      <div style={{position:'relative',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        {wordmark(104*k)}
        <div style={{position:'relative',transform:'rotate(-5deg)',padding:'16px 26px',textAlign:'center',color:C.navy}}>
          <Torn fill={C.tan} points={shape(P_STRIP)}/>
          <div style={{position:'relative',fontFamily:FONT_DISPLAY,fontSize:29*k,lineHeight:1.15}}>“Viva o EAC!<br/>Faça acontecer!”</div>
        </div>
        {seal(145*k)}
      </div>
    </header>

    <div style={{position:'relative',zIndex:3,margin:`-${15*k}px ${28}px 0`,padding:`${20*k}px 28px ${20*k}px`,transform:'rotate(-1deg)',flexShrink:0}}>
      <Torn fill={t.title} points={shape(P_BRUSH)}/>
      <div style={{position:'relative',display:'flex',alignItems:'center',justifyContent:'center',gap:28,color:t.titleText}}>
        {!compact&&<Icon name="calendar" size={76} color={t.titleText} stroke={1.6}/>}
        <div style={{textAlign:'center'}}>
          <div style={{fontFamily:FONT_DISPLAY,fontSize:81*k,lineHeight:1,transform:'rotate(-1deg)'}}>{line1} <span style={{color:t.accent}}>{line2}</span></div>
          <div style={{fontFamily:FONT_BLOCK,fontSize:48*k,marginTop:8}}>{month.toUpperCase()} <span style={{color:t.accent}}>{year}</span></div>
        </div>
      </div>
    </div>

    <div style={{position:'relative',zIndex:2,flex:1,minHeight:0,margin:`${16*k}px ${m}px 0`,display:'flex',flexDirection:'column',justifyContent:entries.length>0&&entries.length<=4?'space-evenly':'flex-start',gap:14}}>
      {entries.map((e,i)=><Card key={e.id} e={e} i={i} h={kind==='evento'?190:format==='feed'?116:format==='square'?87:S.card} big={kind==='evento'}/>)}
      {entries.length===0&&emptyCard}
      {extra>0&&<span style={{alignSelf:'flex-end',fontWeight:900,fontSize:24,color:'#fff',background:C.navy,borderRadius:999,padding:'6px 20px'}}>+{extra} {extra===1?'evento':'eventos'} no calendário completo</span>}
    </div>

    {!compact&&<div style={{position:'relative',zIndex:2,margin:`10px ${m}px 0`,display:'flex'}}>{banner(false)}</div>}

    <footer style={{position:'relative',zIndex:2,margin:`${compact?10:12}px 28px 22px`,padding:compact?'14px 22px':'24px 28px',flexShrink:0}}>
      <Torn fill={t.foot} points={shape(P_FOOT)}/>
      <div style={{position:'relative',display:'flex',alignItems:'center',gap:compact?24:24,color:'#fff'}}>
        <img src={qrData} alt="QR Code da agenda pública" style={{width:compact?110:172,height:compact?110:172,background:'#fff',padding:8,borderRadius:8,flexShrink:0}}/>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontFamily:FONT_BLOCK,fontSize:compact?23:28,lineHeight:1.05}}>NÃO FIQUE DE FORA!</div>
          <div style={{fontFamily:FONT_BLOCK,fontSize:compact?20:24,lineHeight:1.1,color:C.yellow,marginTop:6}}>MARQUE NA AGENDA<br/>E CHAME A GALERA!</div>
          <div style={{fontWeight:900,fontSize:compact?17:19,margin:'14px 0 10px'}}>ACESSE O CALENDÁRIO COMPLETO:</div>
          {urlPill(compact?17:18)}
        </div>
        {!compact&&<div style={{transform:'rotate(5deg)',background:C.paper,color:C.navy,padding:'18px 24px 22px',fontFamily:FONT_DISPLAY,fontSize:23,lineHeight:1.15,textAlign:'center',flexShrink:0,boxShadow:'6px 7px 0 rgba(0,0,0,.25)'}}>
          “Amizade,<br/>fé,<br/>serviço,<br/>sempre!”<div style={{marginTop:12,display:'flex',justifyContent:'center'}}><Icon name="heart" size={30} color={C.navy}/></div>
        </div>}
      </div>
    </footer>
  </div>;
}