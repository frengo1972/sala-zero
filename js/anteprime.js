(() => {
  "use strict";
  const button = document.querySelector("#preview-motion");
  const images = [...document.querySelectorAll("img[data-preview], img[data-motion]")];
  if (!button || !images.length) return;

  // Due tipi di anteprima: registrazioni WebP già presenti e copertine vive
  // disegnate sulle immagini originali (nessun download video aggiuntivo).
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = !preference.matches, frame = 0, last = 0;
  const active = new Set();
  const states = images.map(img => ({
    img, still: img.getAttribute("src"), video: img.dataset.preview || "",
    theme: img.dataset.motion || (img.dataset.preview || "").split("/").pop().split(".")[0],
    canvas: null, ctx: null, visible: false, sizeDirty: true, phase: 0
  }));
  const byImage = new Map(states.map(s => [s.img, s]));
  const TAU = Math.PI * 2;
  const sin = Math.sin, cos = Math.cos, fract = n => n - Math.floor(n);
  const noise = n => fract(sin(n * 127.1 + 311.7) * 43758.5453);
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const color = (rgb, a) => "rgba(" + rgb + "," + clamp(a, 0, 1) + ")";
  const gold = "255,198,98", white = "238,247,255", blue = "100,208,255",
    cyan = "93,247,237", violet = "192,121,255", amber = "255,123,47";

  // Le coordinate delle scene sono normalizzate alla copertina 16:9.
  function glow(ctx, x, y, rx, ry, rgb, a) {
    if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color(rgb, a)); g.addColorStop(.33, color(rgb, a * .35));
    g.addColorStop(1, color(rgb, 0)); ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }
  function dot(ctx, x, y, r, rgb, a) {
    if (a <= 0 || r <= 0) return;
    ctx.fillStyle = color(rgb, a); ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.65, 0, 0, TAU); ctx.fill();
  }
  function line(ctx, x1, y1, x2, y2, rgb, a, width = .002) {
    if (a <= 0) return;
    ctx.strokeStyle = color(rgb, a); ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function ring(ctx, x, y, rx, ry, rgb, a, width = .002, start = 0, end = TAU, angle = 0) {
    if (a <= 0) return;
    ctx.strokeStyle = color(rgb, a); ctx.lineWidth = width;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, start, end); ctx.stroke();
  }
  function pulse(t) { return .5 + .5 * sin(t); }

  // Virtual dolly e deformazioni a fasce, sufficientemente piccole da non
  // alterare i soggetti. Il movimento si ripete senza un salto a fine ciclo.
  const camera = {
    "hero-race":[1.055,.015,.008], creuza:[1.09,.025,.017],
    orpelli:[1.045,.011,.008], sgorbio:[1.045,.011,.007],
    fuochino:[1.025,.006,.003], "banda-di-uno":[1.018,.004,.004],
    bolide:[1.065,.016,.009], slancio:[1.055,.014,.009],
    pastrocchio:[1.045,.009,.006], vortice:[1.07,.014,.008],
    burrasca:[1.06,.013,.010], cedimento:[1.07,.016,.012],
    risonanza:[1.025,.004,.004], nadir:[1.015,.003,.003],
    lampo:[1.055,.009,.007], vulcani:[1.06,.015,.009],
    "atlante-cosmico":[1.012,.003,.004], "scacco-lab":[1,0,0],
    "occhio-e-mente":[1,0,0]
  };
  function background(s, t, w, h) {
    const {ctx, img, theme} = s;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const fit = Math.max(w / iw, h / ih), [zoom, mx, my] = camera[theme] || [1.035,.007,.006];
    const z = zoom + (zoom - 1) * .19 * sin(t * .62);
    const sw = w / fit / z, sh = h / fit / z;
    const hero = theme === "hero-race";
    const sx = clamp((iw - sw) * (hero ? .63 : .5) + iw * mx * sin(t * .57), 0, iw - sw);
    const sy = clamp((ih - sh) * (hero ? .56 : .5) + ih * my * cos(t * .48), 0, ih - sh);
    const warp = ["pastrocchio","vortice","burrasca","lampo","vulcani","bolide"].includes(theme);
    if (!warp) { ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); return; }
    // Distorsioni morbide del mare, del cielo, del fumo o dello slime.
    const bands = 40;
    for (let i = 0; i < bands; i++) {
      const y = i / bands, yy = Math.floor(y * h), next = Math.ceil((i + 1) / bands * h);
      const weight = theme === "burrasca" ? Math.max(0, y - .59) * 2.4
        : theme === "vortice" ? Math.max(0, 1 - y) * .7
        : theme === "pastrocchio" ? .75 * sin(y * Math.PI)
        : Math.max(0, 1 - y) * .55;
      const shift = iw * .010 * weight * sin(t * 1.9 + y * 14);
      ctx.drawImage(img, clamp(sx + shift, 0, iw - sw), sy + sh * y,
        sw, Math.min(ih - sy - sh * y, sh / bands + .7), 0, yy, w, next - yy);
    }
  }

  function dust(ctx, t, x, y, dx, dy, rgb, count = 24, scale = 1) {
    for(let i=0;i<count;i++){
      const p=fract(t * (.22 + noise(i+17)*.25)+noise(i+9));
      const xx=x+dx*p+(noise(i+53)-.5)*.12*p*scale;
      const yy=y+dy*p+(noise(i+80)-.5)*.10*p*scale;
      const a=sin(p*Math.PI)*(.13+.32*noise(i+28));
      dot(ctx,xx,yy,(.0015+.0025*noise(i+33))*scale,rgb,a);
    }
  }

  function scenery(s, t, w, h) {
    const {ctx, theme} = s;
    ctx.save(); ctx.scale(w,h);
    switch(theme) {
      case "hero-race":
      case "creuza": {
        const hero = theme === "hero-race";
        // Terra e foglie scorrono dalla prospettiva del sentiero.
        for(let i=0;i<21;i++){
          const p=fract(t*(hero?.55:.38)+noise(i+8)), side=noise(i+42)>.5?1:-1;
          const cx=hero?.68:.62, cy=hero?.49:.57;
          const x=cx + (side*(.10+noise(i+10)*.46))*p*p;
          const y=cy + .52*p*p;
          line(ctx,x,y,x-side*p*.055,y-p*.05,hero?white:gold,.32*p*p,.0018+.002*p);
        }
        if(!hero) dust(ctx,t,.27,.87,-.25,-.13,"204,170,113",22,1.3);
        break;
      }
      case "orpelli": {
        // Lucine individuali distribuite sulla sagoma dell'albero, non flash a schermo intero.
        const colors=[gold,blue,"255,76,108","161,255,170",white];
        for(let i=0;i<57;i++){
          const y=.18+noise(i+12)*.76, breadth=.025+(y-.12)*.19;
          const x=.52+(noise(i+31)-.5)*2*breadth;
          const a=Math.pow(pulse(t*2.4+noise(i+50)*TAU),2);
          glow(ctx,x,y,.014,.023,colors[i%5],.55*a);
          dot(ctx,x,y,.0027,colors[i%5],.7*a);
        }
        glow(ctx,.53,.08,.075,.105,gold,.12+.12*pulse(t*1.1)); break;
      }
      case "sgorbio": {
        // Segni, scintille e macchie da quaderno, attorno ai personaggi.
        for(let i=0;i<18;i++){
          const a=t*.8+i*2.399, r=.042+.10*noise(i+40);
          const x=.67+cos(a)*r, y=.49+sin(a)*r*1.45;
          line(ctx,x,y,x+cos(a)*.019,y+sin(a)*.03,["255,98,148","78,163,235",gold][i%3],.24+.32*pulse(t*3+i),.0025);
        }
        glow(ctx,.66,.47,.12,.17,"255,126,180",.08+.08*pulse(t*1.9)); break;
      }
      case "fuochino": {
        const origins=[[.18,.21],[.44,.13],[.78,.23],[.88,.38]];
        for(let j=0;j<origins.length;j++){
          const p=fract(t*.27+j*.235), [x,y]=origins[j], rgb=[gold,"255,110,190",cyan,blue][j];
          const a=sin(Math.PI*p)*.68;
          glow(ctx,x,y,.17*p+.035,.24*p+.04,rgb,a*.24);
          for(let i=0;i<25;i++){
            const angle=TAU*i/25+j*.4, r=p*(.095+noise(i+j*40)*.07);
            const px=x+cos(angle)*r,py=y+sin(angle)*r*1.52+p*p*.05;
            line(ctx,px,py,px-cos(angle)*.018*(1-p),py-sin(angle)*.028*(1-p),rgb,a,.002);
            dot(ctx,px,py,.0025,rgb,a);
          }
        }
        break;
      }
      case "banda-di-uno": {
        const paths=[[[.22,.42],[.43,.42],[.43,.65],[.63,.65]],
          [[.78,.30],[.68,.30],[.68,.48],[.54,.48]],
          [[.26,.80],[.43,.80],[.49,.74],[.70,.74]]];
        paths.forEach((path,j)=>{
          const u=fract(t*.18+j*.31)*(path.length-1), i=Math.floor(u), p=u-i;
          const [x,y]=path[i], [xx,yy]=path[i+1];
          const cx=x+(xx-x)*p, cy=y+(yy-y)*p, rgb=[cyan,gold,violet][j];
          ring(ctx,cx,cy,.024,.016,rgb,.8,.0028);
          glow(ctx,cx,cy,.07,.07,rgb,.42);
          line(ctx,x,y,cx,cy,rgb,.34,.0028);
        }); break;
      }
      case "bolide": {
        // Bagliore e spruzzi dell'immagine originale.
        glow(ctx,.49,.59,.22,.20,white,.16+.15*pulse(t*1.9));
        for(let i=0;i<38;i++){
          const p=fract(t*.36+noise(i+2)), a=TAU*noise(i+40), r=p*(.16+.12*noise(i+5));
          const x=.49+cos(a)*r, y=.64+sin(a)*r*.35-p*(1-p)*.4;
          line(ctx,x,y,x-cos(a)*.02,y+.035,white,sin(p*Math.PI)*.50,.002);
        }
        ring(ctx,.49,.65,.14+.26*fract(t*.36),.033+.065*fract(t*.36),blue,.32*(1-fract(t*.36)),.002); break;
      }
      case "slancio": {
        // Scia luminosa, vento e oscillazione vicino alla fune.
        const x=.53+.008*sin(t*2.4);
        glow(ctx,x,.30,.055,.34,gold,.14+.12*pulse(t*2.1));
        line(ctx,.54,.04,x,.44,gold,.42,.0033);
        dust(ctx,t,.53,.43,-.14,.28,gold,23,.9);
        break;
      }
      case "pastrocchio": {
        const rgbs=[cyan,"255,129,212",blue,gold];
        for(let i=0;i<20;i++){
          const p=fract(t*(.18+noise(i+4)*.12)+noise(i+40)), x=.27+noise(i+12)*.45+.006*sin(t+i);
          const y=.34+.46*p;
          const a=sin(p*Math.PI)*.45;
          ring(ctx,x,y,.004+noise(i+20)*.012,.006+noise(i+20)*.017,rgbs[i%4],a,.0016);
          glow(ctx,x,y,.025,.035,rgbs[i%4],a*.25);
        }
        glow(ctx,.48+.1*sin(t*.7),.33,.16,.13,white,.1); break;
      }
      case "vortice": {
        // Polvere e frammenti di nuvola orbitano intorno all'imbuto.
        for(let i=0;i<44;i++){
          const y=.25+noise(i+2)*.61, a=t*(1.9+y*2.3)+noise(i+3)*TAU;
          const r=.137*(1-y)+.025, x=.50+r*cos(a);
          const yy=y + .032*sin(a);
          line(ctx,x,yy,x-r*.22*sin(a),yy-.014*cos(a),"199,194,183",.15+.28*pulse(a),.0024);
        }
        dust(ctx,t,.49,.88,.25,-.08,"155,145,116",25,.9); break;
      }
      case "burrasca": {
        for(let i=0;i<35;i++){
          const p=fract(t*(.6+noise(i+19)*.3)+noise(i+5)), x=fract(noise(i+47)+t*.022);
          const y=p;
          line(ctx,x,y,x-.035,y+.09,white,.23,.0016);
        }
        for(let i=0;i<24;i++){
          const p=fract(t*.64+noise(i+55)), x=.69+p*.30+(noise(i+20)-.5)*.10;
          const y=.76-.18*sin(p*Math.PI)+(noise(i+11)-.5)*.09;
          dot(ctx,x,y,.0025,white,.60*sin(p*Math.PI));
        }
        break;
      }
      case "cedimento": {
        dust(ctx,t,.50,.66,-.13,.27,"208,184,147",32,1.6);
        dust(ctx,t,.53,.66,.17,.27,"234,208,174",31,1.2);
        for(let i=0;i<24;i++){
          const p=fract(t*.42+noise(i+5)), x=.49+(noise(i+8)-.5)*(.08+.27*p);
          const y=.44+.45*p*p+noise(i+3)*.10;
          const r=.004+noise(i+12)*.004;
          ctx.save();ctx.translate(x,y);ctx.rotate(p*6+i);ctx.fillStyle=color("191,166,135",sin(Math.PI*p)*.53);
          ctx.fillRect(-r,-r,r*1.5,r*2);ctx.restore();
        }
        break;
      }
      case "risonanza": {
        for(let i=0;i<8;i++){
          const p=fract(t*.30+i/8), a=TAU*(i/8)+t*.19, r=.04+p*p*.50;
          ring(ctx,.5,.5,r,r*1.14,[cyan,violet,blue][i%3],.30*sin(p*Math.PI),.003, a,a+1.6);
        }
        for(let i=0;i<22;i++){
          const p=fract(t*.55+noise(i+8)),a=noise(i+20)*TAU,r=.07+.46*p*p;
          line(ctx,.5+cos(a)*r,.5+sin(a)*r,.5+cos(a)*(r+.045*p),.5+sin(a)*(r+.055*p),i%2?cyan:violet,.5*p,.0022);
        }
        glow(ctx,.5,.50,.12,.18,blue,.16+.16*pulse(t*2.2)); break;
      }
      case "nadir": {
        for(let i=0;i<34;i++){
          const x=fract(noise(i+2)+t*.018), y=noise(i+89);
          // Tenere libero il titolo e le scritte del menu.
          if(x<.47&&y>.25&&y<.85)continue;
          dot(ctx,x,y,.0017+noise(i+16)*.0019,white,.23+.40*pulse(t*1.4+i));
        }
        [[.61,.39],[.90,.43],[.81,.84]].forEach(([x,y],i)=>glow(ctx,x,y,.04,.055,i?amber:blue,.20+.25*pulse(t*2+i)));
        break;
      }
      case "lampo": {
        // Solo una trasformazione atmosferica dell'illustrazione esistente.
        glow(ctx,.49,.39,.30,.38,gold,.06+.09*pulse(t*.9));
        for(let i=0;i<33;i++){
          const p=fract(t*.13+noise(i+55)), x=.49+(noise(i+3)-.5)*(.15+.40*p);
          const y=.74-.56*p+(.09*noise(i+4));
          glow(ctx,x,y,.028+.03*p,.045+.05*p,"202,158,103",sin(p*Math.PI)*.10);
        }
        break;
      }
      case "vulcani": {
        for(let i=0;i<37;i++){
          const p=fract(t*.21+noise(i+8)), x=.48+.13*p+(noise(i+49)-.5)*(.03+.16*p);
          const y=.61-.56*p;
          const a=sin(p*Math.PI);
          glow(ctx,x,y,.021+.040*p,.025+.060*p,"127,119,108",a*.23);
          if(i%3===0)dot(ctx,x-.11*p,y+.04,.0025,amber,a*.62);
        }
        break;
      }
      case "atlante-cosmico": {
        for(let i=0;i<43;i++){
          const x=.50+noise(i+19)*.49, y=noise(i+7);
          if(y>.50&&y<.91&&x<.83)continue;
          dot(ctx,x,y,.0012+noise(i+16)*.002,white,.18+.55*pulse(t*1.3+i));
        }
        const a=t*.95, x=.25+.23*cos(a), y=.48+.15*sin(a);
        glow(ctx,x,y,.023,.035,blue,.50);dot(ctx,x,y,.0035,white,.8);
        ring(ctx,.25,.48,.23,.15,blue,.29,.0017,a-.70,a+.03);
        break;
      }
      case "scacco-lab": {
        // Evidenziazione della scacchiera, come una sequenza del coach.
        const cells=[[3,5],[4,3],[2,4],[5,2],[4,4],[1,6]];
        const p=t*.48, [col,row]=cells[Math.floor(p)%cells.length];
        const a=sin(Math.PI*fract(p)), x=.076+col*.0618, y=.083+row*.112;
        ctx.fillStyle=color("255,194,46",a*.37);ctx.fillRect(x,y,.062,.112);
        ctx.strokeStyle=color("255,187,39",a*.9);ctx.lineWidth=.004;ctx.strokeRect(x+.002,y+.003,.058,.106);
        break;
      }
      case "occhio-e-mente": {
        const seq=[[1,2],[0,4],[4,3],[0,1],[3,0],[2,4],[1,0]];
        const p=t*.7, [col,row]=seq[Math.floor(p)%seq.length];
        const x=.56+col*.079, y=.14+row*.147, a=sin(Math.PI*fract(p));
        ctx.fillStyle=color("73,112,245",.20*a);ctx.fillRect(x,y,.073,.135);
        ctx.strokeStyle=color("53,83,205",.85*a);ctx.lineWidth=.003;
        ctx.strokeRect(x,y,.073,.135);
        ring(ctx,.20+.18*pulse(t*1.15),.17,.012,.02,"19,140,109",.78,.003);
        break;
      }
      default: {
        // Ripiego per le anteprime registrate nel caso il WebP sia assente.
        glow(ctx,.5+.28*sin(t*.72),.44,.28,.40,white,.07+.08*pulse(t)); break;
      }
    }
    ctx.restore();
  }

  function createCanvas(s) {
    if(s.canvas) return true;
    const canvas = document.createElement("canvas");
    canvas.className = "cover-motion";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d", {alpha:false});
    if(!ctx) return false;
    s.img.after(canvas); s.canvas=canvas; s.ctx=ctx;
    return true;
  }
  function resize(s) {
    const rect=s.img.getBoundingClientRect();
    if(!rect.width || !rect.height) return false;
    const max=s.theme==="hero-race"?1100:640;
    const w=Math.min(max,Math.max(1,Math.round(rect.width*Math.min(devicePixelRatio||1,1.5))));
    const h=Math.max(1,Math.round(w*rect.height/rect.width));
    if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h;}
    s.sizeDirty=false;return true;
  }
  function stop(s) {
    active.delete(s);
    if(s.canvas)s.canvas.classList.remove("is-playing");
  }
  function queue() {
    if(active.size&&!frame){last=0;frame=requestAnimationFrame(tick);}
    if(!active.size&&frame){cancelAnimationFrame(frame);frame=0;}
  }
  function tick(now) {
    frame=0;
    if(!enabled||document.hidden){active.forEach(stop);return;}
    if(!last||now-last>=32){
      const dt=last?Math.min((now-last)/1000,.10):1/30;last=now;
      for(const s of active){
        if(!s.visible||!s.img.complete||!s.img.naturalWidth){stop(s);continue;}
        if(s.sizeDirty&&!resize(s))continue;
        const {ctx,canvas}=s;s.phase+=dt;
        const t=s.phase;
        try{
          background(s,t,canvas.width,canvas.height);
          scenery(s,t,canvas.width,canvas.height);
          canvas.classList.add("is-playing");
        }catch(e){stop(s);}
      }
    }
    if(active.size)frame=requestAnimationFrame(tick);
  }
  function update(s) {
    const playing=enabled&&!document.hidden&&s.visible;
    if(s.video){
      stop(s);
      const next=playing?s.video:s.still;
      if(s.img.getAttribute("src")!==next)s.img.setAttribute("src",next);
    }else if(playing&&s.img.complete&&s.img.naturalWidth&&createCanvas(s)){
      s.sizeDirty=true;active.add(s);
    }else stop(s);
  }
  function render() {
    button.setAttribute("aria-pressed",String(enabled));
    button.textContent=enabled?"Anteprime animate · attive":"Anteprime animate · ferme";
    states.forEach(update);queue();
  }

  if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const s=byImage.get(entry.target);s.visible=entry.isIntersecting&&entry.intersectionRatio>=.18;update(s);
      }
      queue();
    },{threshold:[0,.18]});
    states.forEach(s=>observer.observe(s.img));
  }else{
    const scan=()=>{
      states.forEach(s=>{
        const r=s.img.getBoundingClientRect();
        s.visible=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;update(s);
      });queue();
    };
    addEventListener("scroll",scan,{passive:true});addEventListener("resize",scan);scan();
  }

  states.forEach(s=>{
    s.img.addEventListener("load",()=>{update(s);queue();});
    s.img.addEventListener("error",()=>{
      if(s.video&&s.img.getAttribute("src")===s.video){
        s.video="";s.img.setAttribute("src",s.still);update(s);queue();
      }
    });
  });
  const resized=()=>{states.forEach(s=>{s.sizeDirty=true;});};
  addEventListener("resize",resized,{passive:true});
  if("ResizeObserver" in window){
    const observer=new ResizeObserver(entries=>entries.forEach(e=>{byImage.get(e.target).sizeDirty=true;}));
    states.forEach(s=>observer.observe(s.img));
  }
  document.addEventListener("visibilitychange",render);
  button.addEventListener("click",()=>{enabled=!enabled;render();});
  const preferenceChanged=()=>{enabled=!preference.matches;render();};
  if(preference.addEventListener)preference.addEventListener("change",preferenceChanged);
  else if(preference.addListener)preference.addListener(preferenceChanged);
  button.hidden=false;render();
})();
