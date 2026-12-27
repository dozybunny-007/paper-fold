import{j as e,r as s}from"./react-vendor-DXcH-vAE.js";import{j as D,n as W,p as U,o as X,q as Y}from"./index-B-fSDTe5.js";const L=[["select","选纸"],["prepare","准备"],["fold","折纸"],["done","完成"]];function Z({active:n}){const t=L.findIndex(([a])=>a===n);return e.jsx("ol",{"aria-label":"折纸进度",className:"flex items-center justify-center gap-0.5 whitespace-nowrap text-xs sm:gap-3 sm:text-sm",children:L.map(([a,i],o)=>e.jsxs("li",{"aria-current":a===n?"step":void 0,className:"flex items-center gap-0.5 sm:gap-3",children:[o>0&&e.jsx("span",{"aria-hidden":"true",className:"text-[#907ca8]",children:"✦"}),e.jsx("span",{className:a===n?"rounded-full bg-gradient-to-r from-blue-400 to-violet-500 px-2 py-1 font-bold text-white shadow-sm sm:px-4 sm:py-2":o<t?"text-[#7755ac]":"text-[#907ca8]",children:i})]},a))})}const $=`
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
`;function q({state:n,action:t,showGuides:a}){const i=s.useId(),{stationaryFaces:o,movingFaces:p}=U(n,t),d=[...o,...p],{start:u,end:c}=t.crease,[x,b]=t.movingPoint,[N,m]=t.targetPoint,{viewBox:h}=X([...d.flatMap(g=>g.vertices2D),...a?[u,c,t.movingPoint,t.targetPoint]:[]],.16);return e.jsxs("svg",{viewBox:h,role:"img","aria-label":`第 ${t.step} 步折纸图`,children:[e.jsx("defs",{children:e.jsx("marker",{id:i,viewBox:"0 0 10 10",refX:"13",refY:"5",markerWidth:"5",markerHeight:"5",orient:"auto",children:e.jsx("path",{d:"M 0 0 L 10 5 L 0 10 Z",fill:"#633A20"})})}),e.jsx(Y,{state:{...n,faces:d},highlightMoving:!0}),a&&e.jsxs(e.Fragment,{children:[e.jsx("line",{x1:u[0],y1:u[1],x2:c[0],y2:c[1],stroke:"#4D4944",strokeWidth:.018,strokeDasharray:"0.055 0.035"}),e.jsx("line",{x1:x,y1:b,x2:N,y2:m,stroke:"#633A20",strokeWidth:.022,markerEnd:`url(#${i})`}),e.jsx("circle",{cx:N,cy:m,r:.026,fill:"#633A20",stroke:"white",strokeWidth:.008})]})]})}function G({tutorial:n}){const{actions:t,paper:a,title:i}=n,o=s.useId();return e.jsxs("section",{className:"hidden print:block printable-manual","aria-labelledby":o,children:[e.jsx("style",{children:$}),e.jsxs("header",{children:[e.jsx("h1",{id:o,children:"PaperFold 纸间 · 折纸说明书"}),e.jsx("h2",{children:i}),n.attribution&&e.jsx("p",{children:n.attribution}),e.jsxs("p",{children:["正面",e.jsx("span",{"aria-hidden":"true",className:"printable-manual-swatch",style:{backgroundColor:a.frontColor}}),a.frontName," · ","反面",e.jsx("span",{"aria-hidden":"true",className:"printable-manual-swatch",style:{backgroundColor:a.backColor}}),a.backName," · 共 ",t.length," 步"]}),n.engineModelId&&e.jsx("img",{src:n.thumbUrl,width:150,alt:i})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4 printable-manual-grid",children:[t.map((p,d)=>{var x,b;const u=(b=(x=n.foldFrames)==null?void 0:x[d+1])==null?void 0:b.transition,c=!n.engineModelId&&(!n.foldFrames||(u==null?void 0:u.kind)==="fold"&&!!u.crease);return e.jsxs("article",{className:"break-inside-avoid printable-manual-card",children:[e.jsxs("h3",{children:["第 ",p.step," 步",c&&e.jsx("span",{className:"printable-manual-fold-type",children:p.foldType==="valley"?"往前折（谷折）":"往后折（山折）"})]}),!n.engineModelId&&e.jsx(q,{state:D(n,c?d:d+1),action:p,showGuides:c}),e.jsx("p",{children:e.jsx("strong",{children:p.shortInstruction})}),e.jsx("p",{children:p.instruction.replaceAll("谷折","往前折").replaceAll("山折","往后折")})]},p.id)}),e.jsxs("article",{className:"break-inside-avoid printable-manual-card",children:[e.jsx("h3",{children:"折好后长这样"}),e.jsx(W,{tutorial:n})]})]})]})}const M={next:/下一步|折好了|下一个|继续/,prev:/上一步|回去|退一步/,replay:/重播|再看一遍|再放一遍|重新播放/,slow:/慢一点|慢放|放慢|太快了/,confused:/没看懂|看不懂|不明白|帮帮我/},H={"not-allowed":"麦克风权限未开启。你可以在浏览器设置里允许访问，也可以用按钮控步。","service-not-allowed":"浏览器未开启语音识别服务，你可以用按钮控步。","audio-capture":"没有找到可用的麦克风，你可以检查设备连接或用按钮控步。",network:"语音识别服务连接失败，请稍后再试。","no-speech":"刚才没有听清，请再试一次。","language-not-supported":"当前浏览器暂不支持中文语音识别，你可以用按钮控步。"};function J(n){const t=typeof window>"u"?void 0:window,a=(t==null?void 0:t.SpeechRecognition)??(t==null?void 0:t.webkitSpeechRecognition),i=t==null?void 0:t.speechSynthesis,o=!!(i&&typeof SpeechSynthesisUtterance<"u"),[p,d]=s.useState(!1),[u,c]=s.useState(!1),[x,b]=s.useState(""),[N,m]=s.useState(null),h=s.useRef(null),g=s.useRef(null),C=s.useRef(n);s.useEffect(()=>{C.current=n},[n]);const I=s.useCallback(()=>{const r=g.current;r&&(g.current=null,r.onend=null,r.onerror=null,i==null||i.cancel())},[i]),R=s.useCallback(()=>{I(),d(!1)},[I]),A=s.useCallback((r,f=1)=>{if(R(),!o||!i||!r.trim())return;m(null);const l=new SpeechSynthesisUtterance(r);l.lang="zh-CN",l.rate=Number.isFinite(f)?Math.min(10,Math.max(.1,f)):1;const v=i.getVoices(),k=v.find(S=>S.lang.toLowerCase()==="zh-cn")??v.find(S=>/^zh(?:-|$)/i.test(S.lang));k&&(l.voice=k);const y=()=>{g.current===l&&(g.current=null,d(!1))};l.onend=y,l.onerror=()=>{g.current===l&&(y(),m("暂时无法朗读，你可以查看屏幕上的步骤说明。"))},g.current=l,d(!0);try{i.speak(l)}catch{y(),m("暂时无法朗读，你可以查看屏幕上的步骤说明。")}},[R,i,o]),P=s.useCallback(()=>{const r=h.current;if(r){h.current=null,r.onresult=null,r.onerror=null,r.onend=null;try{r.abort()}catch{}}},[]),j=s.useCallback(()=>{P(),c(!1)},[P]),z=s.useCallback(()=>{if(!h.current){if(!a){m("当前浏览器暂不支持语音控步，你可以用按钮继续。");return}m(null);try{const r=new a;r.lang="zh-CN",r.continuous=!0,r.interimResults=!1,r.onresult=({resultIndex:f,results:l})=>{var v;for(let k=f;k<l.length;k++){if(h.current!==r||g.current)return;const y=l[k];if(!y.isFinal)continue;const S=y[0].transcript.trim();b(S);const B=S.replace(/[\s\p{P}]/gu,""),F=Object.keys(M).map(w=>({command:w,position:B.search(M[w])})).filter(w=>w.position>=0).sort((w,T)=>w.position-T.position)[0];F&&((v=C.current)==null||v.call(C,F.command))}},r.onerror=({error:f})=>{j(),f!=="aborted"&&m(H[f]??"暂时无法使用语音控步，请稍后再试。")},r.onend=()=>{h.current=null,c(!1)},h.current=r,r.start(),c(!0)}catch{j(),m("无法启动麦克风，请检查浏览器权限后再试。")}}},[a,j]),E=s.useCallback(()=>{h.current?j():z()},[z,j]);return s.useEffect(()=>()=>{P(),I()},[P,I]),{speak:A,stopSpeaking:R,isSpeaking:p,ttsSupported:o,isListening:u,asrSupported:!!a,lastTranscript:x,speechError:N,toggleListening:E,startListening:z,stopListening:j}}export{Z as P,G as a,J as u};
