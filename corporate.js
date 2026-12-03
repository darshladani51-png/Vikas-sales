/* Vikas Sales appearance control: follows device theme until the visitor chooses one. */
(()=> {
  const key="vikas-sales-theme";
  const media=window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  const saved=()=>{try{return localStorage.getItem(key)}catch(e){return null}};
  const apply=(choice)=>{
    const dark=choice==="dark" || (!choice && !!(media&&media.matches));
    document.documentElement.classList.toggle("dark-mode",dark);
    document.documentElement.dataset.theme=dark?"dark":"light";
    const button=document.querySelector(".theme-toggle");
    if(button){
      button.textContent=dark?"☀":"☾";
      button.setAttribute("aria-label",dark?"Switch to light mode":"Switch to dark mode");
      button.title=dark?"Switch to light mode":"Switch to dark mode";
    }
  };
  const init=()=>{
    apply(saved());
    const nav=document.querySelector(".nav-wrap");
    if(nav&&!document.querySelector(".theme-toggle")){
      const button=document.createElement("button");
      button.type="button";button.className="theme-toggle";
      button.setAttribute("aria-label","Switch colour theme");
      button.addEventListener("click",()=>{
        const next=document.documentElement.classList.contains("dark-mode")?"light":"dark";
        try{localStorage.setItem(key,next)}catch(e){}
        apply(next);
      });
      const holder=nav.querySelector(".catalog-actions")||nav;
      holder.appendChild(button);
      apply(saved());
    }
    if(media){
      const onChange=()=>{if(!saved())apply(null)};
      if(media.addEventListener)media.addEventListener("change",onChange);
      else if(media.addListener)media.addListener(onChange);
    }
    const menu=document.querySelector(".menu-toggle"),mobile=document.querySelector(".mobile-nav");
    if(menu&&mobile)menu.addEventListener("click",()=>{
      const open=mobile.classList.toggle("open");
      menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";
    });
    document.querySelectorAll("[data-year]").forEach(el=>el.textContent=new Date().getFullYear());
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
