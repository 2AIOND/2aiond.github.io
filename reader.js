(() => {
  "use strict";

  const BRAND_KEY = "enty-brand";
  const IMAGE_KEY = "enty-avatars";
  const DEFAULT_PAIR = "2AIOND";
  const DEFAULT_IMAGES = {
    banner: "images/banner_default.png",
    "portrait:char1": "images/char1_default.png",
    "portrait:char2": "images/char2_default.png",
  };

  const SIZES = { banner: 1280, portrait: 640 };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }

  function start() {
    const MANIFEST = window.ENTY_MANIFEST;
    if (!MANIFEST) return;

    const reader = document.getElementById("reader");
    if (!reader) return;

    const frame = document.getElementById("reader-frame");
    const empty = document.getElementById("reader-empty");
    const title = document.getElementById("reader-title");
    const sub = document.getElementById("reader-sub");
    const back = document.getElementById("reader-back");
    const picker = document.getElementById("reader-picker");
    const banner = document.querySelector("[data-banner]");
    let pair = document.getElementById("reader-pair");

    const wide = matchMedia("(min-width: 64rem)");

    const escapeHtml = text => String(text).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

    const clockOf = stamp => {
      const match = String(stamp || "").match(/(오전|오후)\s*(\d{1,2}):(\d{2})/);
      return match ? `${match[1]} ${Number(match[2])}:${match[3]}` : "";
    };

    const readJson = key => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "{}");
        return value && typeof value === "object" ? value : {};
      } catch {
        return {};
      }
    };

    const writeJson = (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    };

    let brand = readJson(BRAND_KEY);
    let images = readJson(IMAGE_KEY);

    const nameOf = id =>
      brand.names?.[id] || MANIFEST.characters[id]?.names?.[0] || id;

    function shrink(file, max) {
      return new Promise((resolve, reject) => {
        const fileReader = new FileReader();
        fileReader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
        fileReader.onload = () => {
          const image = new Image();
          image.onerror = () => reject(new Error("이미지를 열지 못했습니다."));
          image.onload = () => {
            const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.naturalWidth * scale);
            canvas.height = Math.round(image.naturalHeight * scale);
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            let url = canvas.toDataURL("image/webp", 0.82);
            if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", 0.85);
            resolve(url);
          };
          image.src = fileReader.result;
        };
        fileReader.readAsDataURL(file);
      });
    }

    let pendingSlot = null;

    function pick(slot) {
      pendingSlot = slot;
      picker.value = "";
      picker.click();
    }

    picker?.addEventListener("change", async () => {
      const file = picker.files?.[0];
      if (!file || !pendingSlot) return;
      const slot = pendingSlot;
      pendingSlot = null;

      try {
        images[slot] = await shrink(file, slot === "banner" ? SIZES.banner : SIZES.portrait);
        if (!writeJson(IMAGE_KEY, images)) {
          alert("저장 공간이 부족해 이번 방문에만 적용됩니다.");
        }
        paintImages();
      } catch (error) {
        alert(error.message);
      }
    });

    function paintImages() {
      const bannerUrl = images.banner || DEFAULT_IMAGES.banner;
      banner.style.backgroundImage = bannerUrl ? `url("${bannerUrl}")` : "";
      banner.dataset.set = String(Boolean(bannerUrl));

      for (const button of document.querySelectorAll("[data-portrait]")) {
        const url = images[`portrait:${button.dataset.portrait}`] || DEFAULT_IMAGES[`portrait:${button.dataset.portrait}`];
        button.style.backgroundImage = url ? `url("${url}")` : "";
        button.dataset.set = String(Boolean(url));
      }
    }

    banner.addEventListener("click", () => pick("banner"));
    for (const button of document.querySelectorAll("[data-portrait]")) {
      button.addEventListener("click", () => pick(`portrait:${button.dataset.portrait}`));
    }

    function paintNames() {
      pair.textContent = brand.pair || DEFAULT_PAIR;
      document.title = brand.pair || DEFAULT_PAIR;
      for (const node of document.querySelectorAll("[data-name]")) {
        node.textContent = nameOf(node.dataset.name);
      }
      for (const button of document.querySelectorAll("[data-portrait]")) {
        button.setAttribute("aria-label", `${nameOf(button.dataset.portrait)} 이미지 바꾸기`);
      }
    }

    pair.addEventListener("click", () => {
      const input = document.createElement("input");
      input.className = "reader-pair-input";
      input.value = brand.pair || "ENTY";
      input.maxLength = 40;
      input.setAttribute("aria-label", "페어명");

      let settled = false;
      const commit = save => {
        if (settled) return;
        settled = true;
        if (save) {
          brand.pair = input.value.trim() || DEFAULT_PAIR;
          writeJson(BRAND_KEY, brand);
        }
        input.replaceWith(pair);
        paintNames();
      };

      input.addEventListener("keydown", event => {
        if (event.key === "Enter") commit(true);
        if (event.key === "Escape") commit(false);
      });
      input.addEventListener("blur", () => commit(true));

      pair.replaceWith(input);
      input.focus();
      input.select();
    });

    const byFile = new Map(MANIFEST.logs.map(log => [log.file, log]));

    const $ = selector => document.querySelector(selector);
    const prefs = readJson("archive-v1");
    const save = () => writeJson("archive-v1",prefs);
    const works = window.archiveWorks;
    const music = new Map([
      ["1jdb_GrBUADw6MIk2frDsQiNpq8JVWvRxv8y3_ZhC8ME", "https://youtu.be/qNCkTfuyjU8?si=5IUyP-AlGeL91BiS"],
      ["12eAy1FjsgT1a7HeKGEKQIg0O3ZMQ3aYvqSrZDHrLrn8", "https://youtu.be/T2cJRHoHEog?si=FzdSBpuHaEsbBNla"],
      ["1h3JdTtM8vGHR7H2fvCBCR4rEN5Bkr3BWO9HC6iQq7Uo", "https://youtu.be/gi8PIyKQRxY?si=Y-RRjG6sw6dxlVfq"],
    ]);
    const star = $("#star");
    const order = $("#order");
    const article = $(".folio article");
    const zoom = $("#zoom");
    const buttons = works.map((work,i)=>{
      const b = document.createElement("button");
      b.innerHTML = "0"+(i+1)+"　"+escapeHtml(work.title)+"<small>"+work.author+" · "+(work.date||"그림 2장")+"</small>";
      b.onclick = ()=>showWork(i);
      $(".folio aside").append(b);
      return b;
    });
    function mode(books){
      reader.classList.toggle("books",books);
      $("#books").setAttribute("aria-pressed",books);
      $("#threads").setAttribute("aria-pressed",!books);
    }
    function resize(delta){
      prefs.size = Math.max(14,Math.min(25,(prefs.size||17)+delta));
      article.style.setProperty("--size",prefs.size+"px");
      save();
    }
    function showWork(i){
      mode(true);
      const w = works[i];
      article.querySelector("audio")?.pause?.();
      prefs.work = i;
      resize(0);
      history.replaceState(null,"","#work="+(i+1));
      buttons.forEach((b,n)=>b.setAttribute("aria-current",n===i));
      buttons[i].scrollIntoView({block:"nearest",inline:"nearest"});
      article.innerHTML = '<h1>'+escapeHtml(w.title)+'</h1><small>'+w.author+(w.date?'　·　'+w.date:'　·　그림 2장')+'</small><nav></nav>';
      function action(label,fn,disabled=false){
        const b=document.createElement("button");
        b.textContent=label;
        b.onclick=fn;
        b.disabled=disabled;
        article.querySelector("nav:last-child").append(b);
      }
      if(w.id){
        const link=document.createElement("a");
        link.href="https://docs.google.com/document/d/"+w.id+"/edit?tab=t.0";
        link.target="_blank";
        link.rel="noopener noreferrer";
        link.textContent="원문 보기 ↗";
        article.querySelector("nav").append(link);
        if(music.has(w.id)){
          const bgm=document.createElement("a");
          bgm.href=music.get(w.id);
          bgm.target="_blank";
          bgm.rel="noopener noreferrer";
          bgm.setAttribute("aria-label",w.title+" 배경음악 YouTube에서 듣기 (새 탭)");
          const row=document.createElement("div");
          row.style.cssText="margin:1rem 0;font:14px system-ui;overflow-wrap:anywhere";
          bgm.style.cssText="display:inline-block;padding:.7rem 1rem;background:color-mix(in srgb,currentColor 7%,transparent)";
          bgm.textContent="♫ 배경음악 듣기 ↗";
          if(w.audio){
            const player=document.createElement("audio");
            player.controls=true;
            player.preload="none";
            player.src=w.audio;
            player.style.cssText="display:block;width:100%;max-width:420px;margin-bottom:8px";
            player.setAttribute("aria-label","배경음악");
            row.append(player);
          }
          row.append(bgm);
          article.querySelector("nav").after(row);
        }
        action("가 −",()=>resize(-1));
        action("가 +",()=>resize(1));
        if(!i) action("답장 보기 ↓",()=>article.querySelector("h2").scrollIntoView());
        for(const line of w.paragraphs){
          if(w.id==="1h3JdTtM8vGHR7H2fvCBCR4rEN5Bkr3BWO9HC6iQq7Uo" && line===w.paragraphs[0] && line.trim()==="Call You Mine") continue;
          const p=document.createElement("p");
          p.textContent=line;
          article.append(p);
        }
      }
      if(i<2){
        if(!i){
          const heading=document.createElement("h2");
          heading.textContent="02　도망에 대한 답장 · 이온 · 2026.11.29";
          heading.style.cssText="margin:4rem 0 1rem;font:16px serif";
          article.append(heading);
        }
        works[1].images.forEach((src,n)=>{
          const b=document.createElement("button");
          b.className="drawing";
          const img=new Image();
          img.alt=n?"12월, 눈물을 흘리는 이온":"11월의 달력과 이온";
          img.src=src;
          img.width=1200;
          img.style.height="auto";
          img.style.aspectRatio="12/7";
          b.append(img);
          b.onclick=()=>{zoom.replaceChildren(img.cloneNode());zoom.showModal()};
          article.append(b);
        });
      }
      article.append(document.createElement("nav"));
      action("← 이전 로그",()=>showWork(i-1),!i);
      action("다음 로그 →",()=>showWork(i+1),i===works.length-1);
      article.scrollTop=prefs["work"+i]||0;
    }
    zoom.onclick=()=>zoom.close();
    article.onscroll=()=>{prefs["work"+prefs.work]=article.scrollTop;save()};
    $("#books").onclick=()=>showWork(prefs.work||0);
    $("#threads").onclick=()=>{
      article.querySelector("audio")?.pause?.();
      mode(false);
      history.replaceState(null,"",openFile?"#log="+encodeURIComponent(openFile):location.pathname);
    };
    order.onclick=()=>{prefs.desc=!prefs.desc;save();paintLists()};
    star.onclick=()=>{if(openFile){prefs[openFile]=!prefs[openFile];save();paintLists()}};
    const files=[...byFile.keys()];
    $("#prev").onclick=()=>open(files[files.indexOf(openFile)-1]);
    $("#next").onclick=()=>open(files[files.indexOf(openFile)+1]);
    $("#share").onclick=async function(){
      const url=location.href.split("#")[0]+"#log="+encodeURIComponent(openFile);
      try{await navigator.clipboard.writeText(url);this.textContent="복사됨";setTimeout(()=>this.textContent="링크 복사",1400)}
      catch{prompt("링크 복사",url)}
    };
    frame.addEventListener("load",()=>{
      const win=frame.contentWindow;
      const file=openFile;
      if(!file||!win.location.pathname.endsWith(file)) return;
      if(!win.location.search) win.scrollTo(0,prefs["pos:"+file]||0);
      win.addEventListener("scroll",()=>{prefs["pos:"+file]=win.scrollY;save()});
    });

    function paintLists() {
      for (const box of document.querySelectorAll("[data-list]")) {
        const character = box.dataset.list;
        const mine = MANIFEST.logs.filter(log => log.character === character);

        if(prefs.desc) mine.reverse();
        order.textContent=prefs.desc?"최신순 ↓":"오래된순 ↑";
        if (!mine.length) {
          box.innerHTML =
            `<p class="reader-none">${escapeHtml(nameOf(character))}이(가) 시작한 대화가 없습니다.</p>`;
          continue;
        }

        let month = null;
        const parts = [];

        for (const log of mine) {
          if (log.month !== month) {
            month = log.month;
            parts.push(`<div class="reader-month">${month}월</div>`);
          }
          const gens = Object.entries(log.gens)
            .map(([name, gen]) => `${nameOf(name)} ${gen}번`).join(", ");

          parts.push(`
            <button type="button" class="reader-item" data-file="${escapeHtml(log.file)}"
                    title="${escapeHtml(log.label)} · 메시지 ${log.count}개 · 프로필 ${escapeHtml(gens)}"
                    aria-current="false">
              <span class="reader-avatar" style="background-image:url('${escapeHtml(log.avatar)}')"></span>
              <span class="reader-line">${prefs[log.file]?"★ ":""}${escapeHtml(log.text)}</span>
              <span class="reader-when">${escapeHtml(log.label)} ${escapeHtml(clockOf(log.stamp))}</span>
              <span class="reader-badge">${log.count.toLocaleString("ko-KR")}</span>
            </button>
          `);
        }
        box.innerHTML = parts.join("");
      }
      markCurrent();
    }

    let openFile = null;

    function markCurrent() {
      star.textContent=prefs[openFile]?"★ 즐겨찾기":"☆ 즐겨찾기";
      star.disabled=$("#share").disabled=!openFile;
      $("#prev").disabled=files.indexOf(openFile)<=0;
      $("#next").disabled=!openFile||openFile===files.at(-1);
      for (const item of document.querySelectorAll(".reader-item")) {
        item.setAttribute("aria-current", String(item.dataset.file === openFile));
      }
    }

    function open(file, { push = true, jump = "" } = {}) {
      const log = byFile.get(file);
      if (!log) return;

      openFile = file;
      frame.src = file + (jump ? `?${jump}` : "");
      frame.hidden = false;
      empty.hidden = true;

      title.textContent = log.label;
      sub.textContent = `${log.speaker} · 메시지 ${log.count.toLocaleString("ko-KR")}개`;
      reader.dataset.open = "true";
      markCurrent();

      if (push) {
        const hash = `#log=${encodeURIComponent(file)}`;
        if (location.hash.split("&")[0] !== hash) history.replaceState(null, "", hash);
      }
    }

    function close() {
      reader.dataset.open = "false";
      openFile = null;
      markCurrent();
    }

    document.addEventListener("click", event => {
      const item = event.target.closest(".reader-item");
      if (item) {
        open(item.dataset.file);
        return;
      }

      const hit = event.target.closest(".enty-search-result");
      if (hit) {
        event.preventDefault();
        const [file, query] = hit.getAttribute("href").split("?");
        open(file, { jump: query || "" });
      }
    });

    back.addEventListener("click", close);

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && reader.dataset.open === "true" && !wide.matches) close();
    });

    window.addEventListener("enty-brand-change", () => {
      brand = readJson(BRAND_KEY);
      paintNames();
      paintLists();
    });

    window.addEventListener("storage", event => {
      if (event.key === BRAND_KEY) {
        brand = readJson(BRAND_KEY);
        paintNames();
        paintLists();
      } else if (event.key === IMAGE_KEY) {
        images = readJson(IMAGE_KEY);
        paintImages();
      }
    });

    paintNames();
    paintImages();
    paintLists();

    const work=location.hash.match(/^#work=([1-4])$/);
    if(work) showWork(Number(work[1])-1);
    const wanted = (location.hash.match(/log=([^&]+)/) || [])[1];
    if (wanted) open(decodeURIComponent(wanted), { push: false });

    else if (wide.matches && MANIFEST.logs.length) {
      open(MANIFEST.logs[0].file, { push: false });
    }
  }
})();

