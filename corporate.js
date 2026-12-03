/* Vikas Sales site behaviour — fixed light appearance. */
(()=>{
  const init=()=>{
    document.documentElement.classList.remove("dark-mode");
    document.documentElement.dataset.theme="light";
    try{localStorage.removeItem("vikas-sales-theme")}catch(e){}
    const menu=document.querySelector(".menu-toggle"),mobile=document.querySelector(".mobile-nav");
    if(menu&&mobile)menu.addEventListener("click",()=>{
      const open=mobile.classList.toggle("open");
      menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";
    });
    document.querySelectorAll("[data-year]").forEach(el=>el.textContent=new Date().getFullYear());
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
