// script.js - controla cadastro, edição, estoque e dashboard (localStorage)
// Assuma que cadastro.html, estoque.html, dashboard.html e login.html carregam este script via <script defer src="script.js"></script>

// ---------- helpers ----------
function getProdutos(){ return JSON.parse(localStorage.getItem("produtos")||"[]"); }
function saveProdutos(v){ localStorage.setItem("produtos", JSON.stringify(v)); }
function formatarMoedaBrFromNumber(n){ return "R$ " + n.toFixed(2).replace(".", ","); }
function parseMoedaBrToNumber(str){
  if(!str) return 0;
  str = String(str).replace("R$","").replace(/\s/g,"").replace(/\./g,"").replace(",",".");
  let v = Number(str); return isNaN(v)?0:v;
}
function maskCurrencyInput(el){
  el.addEventListener("input", ()=> {
    let only = (el.value||"").replace(/\D/g,"");
    if(!only) only="0";
    let num = (Number(only)/100).toFixed(2)+"";
    num = num.replace(".",",");
    el.value = "R$ "+num;
  });
}

// ---------- Price mask (if present) ----------
document.addEventListener("DOMContentLoaded", ()=>{
  const ip = document.getElementById("preco");
  if(ip) maskCurrencyInput(ip);
});

// ---------- CADASTRO / EDIT ----------
if(document.getElementById("formCad")){
  const form = document.getElementById("formCad");
  const editID = localStorage.getItem("editarID");

  // preload if editing
  if(editID){
    const lista = getProdutos();
    const p = lista.find(x=>String(x.id)===String(editID));
    if(p){
      document.getElementById("nome").value = p.nome || "";
      document.getElementById("categoria").value = p.categoria || "";
      if(document.getElementById("unidade")) document.getElementById("unidade").value = p.unidade || "un";
      if(document.getElementById("peso")) document.getElementById("peso").value = (p.peso!==undefined?p.peso:"");
      document.getElementById("qtd").value = (p.qtd!==undefined?p.qtd:"");
      if(document.getElementById("preco")) document.getElementById("preco").value = formatarMoedaBrFromNumber(Number(p.preco||0));
      document.getElementById("desc").value = p.desc || "";
    }
  }

  form.addEventListener("submit", (e)=>{
    e.preventDefault();
    const nome = (document.getElementById("nome").value||"").trim();
    const categoria = (document.getElementById("categoria").value||"").trim();
    const unidade = (document.getElementById("unidade")?document.getElementById("unidade").value:"un");
    const peso = Number((document.getElementById("peso")?document.getElementById("peso").value:"")||0);
    const qtd = parseInt(document.getElementById("qtd").value||"0",10);
    const preco = parseMoedaBrToNumber(document.getElementById("preco")?document.getElementById("preco").value:"");
    const desc = (document.getElementById("desc").value||"").trim();

    // validações
    if(!nome){ alert("Preencha o nome do produto."); return; }
    if(!Number.isInteger(qtd) || qtd < 0){ alert("Quantidade deve ser número inteiro >= 0."); return; }
    if(isNaN(peso) || peso < 0){ alert("Peso inválido."); return; }
    if(isNaN(preco) || preco < 0){ alert("Preço inválido."); return; }

    let lista = getProdutos();

    if(editID){
      const p = lista.find(x=>String(x.id)===String(editID));
      if(!p){ alert("Produto para edição não encontrado."); localStorage.removeItem("editarID"); return; }
      p.nome = nome; p.categoria = categoria; p.unidade = unidade;
      p.peso = peso; p.qtd = qtd; p.preco = preco; p.desc = desc;
      saveProdutos(lista);
      localStorage.removeItem("editarID");
      window.location = "estoque.html";
      return;
    }

    const novo = {
      id: Date.now(),
      nome,categoria,unidade,peso,qtd,preco,desc
    };
    lista.push(novo); saveProdutos(lista);
    window.location = "estoque.html";
  });
}

// ---------- ESTOQUE (render) ----------
if(document.getElementById("prodList")){
  window.renderEstoque = function(){
    const tabela = document.getElementById("prodList");
    const busca = (document.getElementById("search")?document.getElementById("search").value.toLowerCase():"").trim();
    const lista = getProdutos();
    tabela.innerHTML = "";
    lista
      .filter(p => {
        if(!busca) return true;
        return (p.nome||"").toLowerCase().includes(busca) ||
               (p.categoria||"").toLowerCase().includes(busca) ||
               (p.unidade||"").toLowerCase().includes(busca);
      })
      .forEach(p=>{
        const unidadeFormat = ({un:"",g:"g",kg:"kg",ml:"ml",l:"L"}[p.unidade]||p.unidade);
        const qtdStr = (p.qtd!==undefined?String(p.qtd):"0");
        const pesoStr = (p.unidade==="un"?"":(Number(p.peso)%1===0?String(p.peso):Number(p.peso).toFixed(2).replace(".",",")) + " " + unidadeFormat);
        const precoStr = formatarMoedaBrFromNumber(Number(p.preco||0));
        const tr = document.createElement("tr");
        if(Number(p.qtd) <= 5) tr.classList.add("bg-red-700","text-white");
        tr.innerHTML = `
          <td class="px-4 py-2">${p.nome}</td>
          <td class="px-4 py-2">${p.categoria}</td>
          <td class="px-4 py-2 text-center">${qtdStr}</td>
          <td class="px-4 py-2 text-center">${pesoStr}</td>
          <td class="px-4 py-2 text-right">${precoStr}</td>
          <td class="px-4 py-2 text-center">
            <button onclick="editar(${p.id})" class="px-2 py-1 bg-yellow-500 rounded text-black">Editar</button>
            <button onclick="remover(${p.id})" class="px-2 py-1 bg-red-600 rounded text-white">Excluir</button>
          </td>
        `;
        tabela.appendChild(tr);
      });
  };

  window.editar = function(id){ localStorage.setItem("editarID", id); window.location = "cadastro.html"; };
  window.remover = function(id){
    if(!confirm("Excluir este produto?")) return;
    let lista = getProdutos(); lista = lista.filter(p=>p.id !== id); saveProdutos(lista); renderEstoque();
  };

  document.addEventListener("DOMContentLoaded", renderEstoque);
}

// ---------- DASHBOARD ----------
if(document.getElementById("totalProd")){
  const lista = getProdutos();
  document.getElementById("totalProd").textContent = lista.length;
  document.getElementById("lowProd").textContent = lista.filter(p=>Number(p.qtd) <= 5).length;
  const recent = document.getElementById("recent"); recent.innerHTML = "";
  lista.slice(-5).reverse().forEach(p=>{
    const li = document.createElement("li"); li.textContent = `${p.nome} — qtd: ${p.qtd}`; recent.appendChild(li);
  });
}
