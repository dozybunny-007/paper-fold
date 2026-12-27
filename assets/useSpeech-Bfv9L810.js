import{j as e,r as s}from"./react-vendor-DXcH-vAE.js";import{j as D,n as W,p as X,o as Y,q as $}from"./index-CU_5jpZe.js";const I=[["select","选纸"],["prepare","准备"],["fold","折纸"],["done","完成"]];function Z({active:r}){const t=I.findIndex(([a])=>a===r);return e.jsx("ol",{"aria-label":"折纸进度",className:"flex items-center justify-center gap-1.5 whitespace-nowrap text-xs sm:gap-3 sm:text-sm",children:I.map(([a,i],o)=>e.jsxs("li",{"aria-current":a===r?"step":void 0,className:"flex items-center gap-1.5 sm:gap-3",children:[o>0&&e.jsx("span",{"aria-hidden":"true",className:"text-[#A3A39C]",children:"·"}),e.jsx("span",{className:a===r?"relative font-bold text-[#181818] after:absolute after:-bottom-1.5 after:left-1/2 after:h-px after:w-3 after:-translate-x-1/2 after:bg-current":o<t?"text-[#5C5C56]":"text-[#A3A39C]",children:i})]},a))})}const U=`
  .printable-manual { display: none; }
  @page paperfold-manual { size: A4 portrait; margin: 12mm; }
  @media print {
    .printable-manual {
      display: block;
      page: paperfold-manual;
      color: #222;
      background: white;
      font-size: 10pt;
      line-height: 1.4;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    .printable-manual header { margin-bottom: 4mm; }
    .printable-manual h1 { font-size: 17pt; }
    .printable-manual h2 { font-size: 13pt; }
    .printable-manual h3 { font-size: 11pt; }
    .printable-manual h1, .printable-manual h2, .printable-manual h3,
    .printable-manual p { margin: 0 0 1mm; }
    .printable-manual-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4mm;
    }
    .printable-manual-card {
      break-inside: avoid;
      border: 1px solid #bbb;
      padding: 3mm;
    }
    .printable-manual-card > svg { display: block; width: 100%; height: 36mm; }
    .printable-manual-fold-type { margin-inline-start: 2mm; font-weight: normal; }
    .printable-manual-swatch {
      display: inline-block;
      width: 3mm;
      height: 3mm;
      margin-inline: 1mm;
      border: 1px solid #888;
      vertical-align: middle;
    }
  }
`;function q({state:r,action:t,showGuides:a}){const i=s.useId(),{stationaryFaces:o,movingFaces:p}=X(r,t),u=[...o,...p],{start:d,end:c}=t.crease,[x,b]=t.movingPoint,[C,m]=t.targetPoint,{viewBox:h}=Y([...u.flatMap(f=>f.vertices2D),...a?[d,c,t.movingPoint,t.targetPoint]:[]],.16);return e.jsxs("svg",{viewBox:h,role:"img","aria-label":`第 ${t.step} 步折纸图`,children:[e.jsx("defs",{children:e.jsx("marker",{id:i,viewBox:"0 0 10 10",refX:"13",refY:"5",markerWidth:"5",markerHeight:"5",orient:"auto",children:e.jsx("path",{d:"M 0 0 L 10 5 L 0 10 Z",fill:"#633A20"})})}),e.jsx($,{state:{...r,faces:u},highlightMoving:!0}),a&&e.jsxs(e.Fragment,{children:[e.jsx("line",{x1:d[0],y1:d[1],x2:c[0],y2:c[1],stroke:"#4D4944",strokeWidth:.018,strokeDasharray:"0.055 0.035"}),e.jsx("line",{x1:x,y1:b,x2:C,y2:m,stroke:"#633A20",strokeWidth:.022,markerEnd:`url(#${i})`}),e.jsx("circle",{cx:C,cy:m,r:.026,fill:"#633A20",stroke:"white",strokeWidth:.008})]})]})}function G({tutorial:r}){const{actions:t,paper:a,title:i}=r,o=s.useId();return e.jsxs("section",{className:"hidden print:block printable-manual","aria-labelledby":o,children:[e.jsx("style",{children:U}),e.jsxs("header",{children:[e.jsx("h1",{id:o,children:"PaperFold 纸间 · 折纸说明书"}),e.jsx("h2",{children:i}),r.attribution&&e.jsx("p",{children:r.attribution}),e.jsxs("p",{children:["正面",e.jsx("span",{"aria-hidden":"true",className:"printable-manual-swatch",style:{backgroundColor:a.frontColor}}),a.frontName," · ","反面",e.jsx("span",{"aria-hidden":"true",className:"printable-manual-swatch",style:{backgroundColor:a.backColor}}),a.backName," · 共 ",t.length," 步"]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4 printable-manual-grid",children:[t.map((p,u)=>{var x,b;const d=(b=(x=r.foldFrames)==null?void 0:x[u+1])==null?void 0:b.transition,c=!r.foldFrames||(d==null?void 0:d.kind)==="fold"&&!!d.crease;return e.jsxs("article",{className:"break-inside-avoid printable-manual-card",children:[e.jsxs("h3",{children:["第 ",p.step," 步",c&&e.jsx("span",{className:"printable-manual-fold-type",children:p.foldType==="valley"?"往前折（谷折）":"往后折（山折）"})]}),e.jsx(q,{state:D(r,c?u:u+1),action:p,showGuides:c}),e.jsx("p",{children:e.jsx("strong",{children:p.shortInstruction})}),e.jsx("p",{children:p.instruction.replaceAll("谷折","往前折").replaceAll("山折","往后折")})]},p.id)}),e.jsxs("article",{className:"break-inside-avoid printable-manual-card",children:[e.jsx("h3",{children:"折好后长这样"}),e.jsx(W,{tutorial:r})]})]})]})}const L={next:/下一步|折好了|下一个|继续/,prev:/上一步|回去|退一步/,replay:/重播|再看一遍|再放一遍|重新播放/,slow:/慢一点|慢放|放慢|太快了/,confused:/没看懂|看不懂|不明白|帮帮我/},H={"not-allowed":"麦克风权限未开启。你可以在浏览器设置里允许访问，也可以用按钮控步。","service-not-allowed":"浏览器未开启语音识别服务，你可以用按钮控步。","audio-capture":"没有找到可用的麦克风，你可以检查设备连接或用按钮控步。",network:"语音识别服务连接失败，请稍后再试。","no-speech":"刚才没有听清，请再试一次。","language-not-supported":"当前浏览器暂不支持中文语音识别，你可以用按钮控步。"};function J(r){const t=typeof window>"u"?void 0:window,a=(t==null?void 0:t.SpeechRecognition)??(t==null?void 0:t.webkitSpeechRecognition),i=t==null?void 0:t.speechSynthesis,o=!!(i&&typeof SpeechSynthesisUtterance<"u"),[p,u]=s.useState(!1),[d,c]=s.useState(!1),[x,b]=s.useState(""),[C,m]=s.useState(null),h=s.useRef(null),f=s.useRef(null),N=s.useRef(r);s.useEffect(()=>{N.current=r},[r]);const A=s.useCallback(()=>{const n=f.current;n&&(f.current=null,n.onend=null,n.onerror=null,i==null||i.cancel())},[i]),R=s.useCallback(()=>{A(),u(!1)},[A]),E=s.useCallback((n,g=1)=>{if(R(),!o||!i||!n.trim())return;m(null);const l=new SpeechSynthesisUtterance(n);l.lang="zh-CN",l.rate=Number.isFinite(g)?Math.min(10,Math.max(.1,g)):1;const w=i.getVoices(),k=w.find(S=>S.lang.toLowerCase()==="zh-cn")??w.find(S=>/^zh(?:-|$)/i.test(S.lang));k&&(l.voice=k);const y=()=>{f.current===l&&(f.current=null,u(!1))};l.onend=y,l.onerror=()=>{f.current===l&&(y(),m("暂时无法朗读，你可以查看屏幕上的步骤说明。"))},f.current=l,u(!0);try{i.speak(l)}catch{y(),m("暂时无法朗读，你可以查看屏幕上的步骤说明。")}},[R,i,o]),P=s.useCallback(()=>{const n=h.current;if(n){h.current=null,n.onresult=null,n.onerror=null,n.onend=null;try{n.abort()}catch{}}},[]),j=s.useCallback(()=>{P(),c(!1)},[P]),z=s.useCallback(()=>{if(!h.current){if(!a){m("当前浏览器暂不支持语音控步，你可以用按钮继续。");return}m(null);try{const n=new a;n.lang="zh-CN",n.continuous=!0,n.interimResults=!1,n.onresult=({resultIndex:g,results:l})=>{var w;for(let k=g;k<l.length;k++){if(h.current!==n||f.current)return;const y=l[k];if(!y.isFinal)continue;const S=y[0].transcript.trim();b(S);const M=S.replace(/[\s\p{P}]/gu,""),F=Object.keys(L).map(v=>({command:v,position:M.search(L[v])})).filter(v=>v.position>=0).sort((v,T)=>v.position-T.position)[0];F&&((w=N.current)==null||w.call(N,F.command))}},n.onerror=({error:g})=>{j(),g!=="aborted"&&m(H[g]??"暂时无法使用语音控步，请稍后再试。")},n.onend=()=>{h.current=null,c(!1)},h.current=n,n.start(),c(!0)}catch{j(),m("无法启动麦克风，请检查浏览器权限后再试。")}}},[a,j]),B=s.useCallback(()=>{h.current?j():z()},[z,j]);return s.useEffect(()=>()=>{P(),A()},[P,A]),{speak:E,stopSpeaking:R,isSpeaking:p,ttsSupported:o,isListening:d,asrSupported:!!a,lastTranscript:x,speechError:C,toggleListening:B,startListening:z,stopListening:j}}export{Z as P,G as a,J as u};
