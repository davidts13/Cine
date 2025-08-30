// CineScope — Bootstrap + Vanilla JS
// API endpoints
const API_BASE = "https://movie.azurewebsites.net/api/cartelera";

// UI elements
const gridMovies = document.getElementById("gridMovies");
const filterTitle = document.getElementById("filterTitle");
const filterUbication = document.getElementById("filterUbication");
const filterId = document.getElementById("filterId");
const formFilters = document.getElementById("formFilters");
const btnClearFilters = document.getElementById("btnClearFilters");
const btnRefresh = document.getElementById("btnRefresh");
const selectSort = document.getElementById("selectSort");
const selectPerPage = document.getElementById("selectPerPage");
const pagination = document.getElementById("pagination");
const alertContainer = document.getElementById("alertContainer");
const spinner = document.getElementById("spinner");
const switchDemoData = document.getElementById("switchDemoData");

// Modals & forms
const modalUpsert = new bootstrap.Modal(document.getElementById("modalUpsert"));
const modalDetails = new bootstrap.Modal(document.getElementById("modalDetails"));
const modalDelete = new bootstrap.Modal(document.getElementById("modalDelete"));
const formUpsert = document.getElementById("formUpsert");
const modalUpsertTitle = document.getElementById("modalUpsertTitle");

const upImdbID = document.getElementById("upImdbID");
const upTitle = document.getElementById("upTitle");
const upYear = document.getElementById("upYear");
const upType = document.getElementById("upType");
const upPoster = document.getElementById("upPoster");
const upDescription = document.getElementById("upDescription");
const upUbication = document.getElementById("upUbication");
const upEstado = document.getElementById("upEstado");
const btnSaveUpsert = document.getElementById("btnSaveUpsert");

const detPoster = document.getElementById("detPoster");
const detTitle = document.getElementById("detTitle");
const detYear = document.getElementById("detYear");
const detType = document.getElementById("detType");
const detUbication = document.getElementById("detUbication");
const detDescription = document.getElementById("detDescription");

const delTitle = document.getElementById("delTitle");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

let currentList = [];       // Array of movies currently loaded
let filteredList = [];      // After filters & sorting
let currentPage = 1;
let perPage = parseInt(selectPerPage.value, 10);
let currentSort = selectSort.value;
let deleteTargetId = null;

// A small, built-in demo dataset (used only if API fails or user toggles)
const demoData = [
  {
    "imdbID": "80000",
    "Title": "Titanes del Atlántico",
    "Year": "2013",
    "Type": "Ciencia Ficción",
    "Poster": "https://m.media-amazon.com/images/M/MV5BMTU2ODU4NzE4NF5BMl5BanBnXkFtZTcwNjU0NTQwOQ@@._V1_.jpg",
    "Estado": true,
    "description": "Humanidad en mechas gigantes contra monstruos marinos.",
    "Ubication": "POPCINEMA"
  },
  {
    "imdbID": "80001",
    "Title": "La Sombra del Código",
    "Year": "2020",
    "Type": "Thriller",
    "Poster": "https://m.media-amazon.com/images/M/MV5BZmQ3M2RmYzYtYmIyNy00MGY4LTlmZDQtY2Y2MjFlNzg5NzYxXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_.jpg",
    "Estado": true,
    "description": "Un hacker descubre una conspiración en una megacorporación.",
    "Ubication": "CINÉPOLIS"
  },
  {
    "imdbID": "80002",
    "Title": "Aventura Andina",
    "Year": "2018",
    "Type": "Aventura",
    "Poster": "https://m.media-amazon.com/images/M/MV5BZjhjZmZiNDAtYmQ2YS00ZmViLTg1NjUtYTExOGQ5N2FkNmY2XkEyXkFqcGdeQXVyNjU0OTQ0OTY@._V1_.jpg",
    "Estado": false,
    "description": "Un viaje por la cordillera que cambia vidas.",
    "Ubication": "CINEMA URBANO"
  }
];

// Utilities
function showSpinner(show){
  spinner.classList.toggle("d-none", !show);
}
function showAlert(type, message){
  const el = document.createElement("div");
  el.className = `alert alert-${type} alert-dismissible fade show`;
  el.role = "alert";
  el.innerHTML = `
    <div>${message}</div>
    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button>
  `;
  alertContainer.appendChild(el);
  setTimeout(() => {
    bootstrap.Alert.getOrCreateInstance(el).close();
  }, 6000);
}
function buildQuery(params){
  const url = new URL(API_BASE);
  Object.entries(params).forEach(([k,v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  });
  return url.toString();
}
async function apiFetch(url, options={}){
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if(!res.ok){
    const txt = await res.text().catch(()=> "");
    throw new Error(`HTTP ${res.status} – ${txt || res.statusText}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

// Load list (GET) with optional filters
async function loadList(){
  showSpinner(true);
  try{
    let data;
    if(switchDemoData.checked){
      // Demo mode
      data = demoData;
    }else{
      const id = filterId.value.trim();
      if(id){
        const url = buildQuery({ imdbID: id });
        data = await apiFetch(url);
      }else{
        const title = filterTitle.value.trim();
        const ub = filterUbication.value;
        const url = buildQuery({ title, ubication: ub });
        data = await apiFetch(url);
      }
    }
    // Normalize to array
    currentList = Array.isArray(data) ? data : (data ? [data] : []);
    // Populate ubications if needed
    populateUbications(currentList);
    // Apply sorting
    applySortAndRender();
    showAlert("success", "Lista cargada correctamente.");
  }catch(err){
    showAlert("danger", `No se pudo cargar desde la API. Activa "Modo demo" para probar. <br><code>${err.message}</code>`);
    currentList = [];
    renderGrid();
  }finally{
    showSpinner(false);
  }
}

function populateUbications(list){
  // If filter has only "Todas", populate with unique Ubication from list
  if(filterUbication.options.length <= 1){
    const set = new Set();
    list.forEach(m => {
      if(m.Ubication) set.add(m.Ubication);
    });
    const sorted = Array.from(set).sort((a,b)=>a.localeCompare(b));
    sorted.forEach(u => {
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = u;
      filterUbication.appendChild(opt);
    });
  }
}

function applySortAndRender(){
  currentSort = selectSort.value;
  perPage = parseInt(selectPerPage.value, 10);
  // Filter client-side additionally if ubication or title are set and API returned broader set
  const term = filterTitle.value.trim().toLowerCase();
  const ub = filterUbication.value;
  filteredList = currentList.filter(m => {
    const okTitle = term ? (m.Title || "").toLowerCase().includes(term) : true;
    const okUb = ub ? (m.Ubication === ub) : true;
    return okTitle && okUb;
  });
  // Sort
  filteredList.sort((a,b)=>{
    switch(currentSort){
      case "title-asc": return (a.Title||"").localeCompare(b.Title||"");
      case "title-desc": return (b.Title||"").localeCompare(a.Title||"");
      case "year-desc": return parseInt((b.Year||"0").slice(0,4)) - parseInt((a.Year||"0").slice(0,4));
      case "year-asc": return parseInt((a.Year||"0").slice(0,4)) - parseInt((b.Year||"0").slice(0,4));
      default: return 0;
    }
  });
  currentPage = 1;
  renderGrid();
  renderPagination();
}

function getPageItems(){
  const start = (currentPage - 1) * perPage;
  return filteredList.slice(start, start + perPage);
}

function renderGrid(){
  gridMovies.innerHTML = "";
  const chunk = getPageItems();
  if(chunk.length === 0){
    gridMovies.innerHTML = `<div class="col-12"><div class="alert alert-warning">No hay resultados.</div></div>`;
    return;
  }
  for(const m of chunk){
    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-md-4 col-lg-3";
    col.innerHTML = `
      <div class="card movie-card h-100 position-relative">
        <span class="badge badge-status ${m.Estado ? "text-bg-success" : "text-bg-secondary"}">
          ${m.Estado ? "Activa" : "Inactiva"}
        </span>
        <img src="${sanitizeUrl(m.Poster)}" alt="Poster" class="movie-poster" onerror="this.src='https://via.placeholder.com/600x900?text=Sin+Poster';" />
        <div class="card-body">
          <h5 class="card-title mb-1">${escapeHtml(m.Title || "Sin título")}</h5>
          <div class="text-muted small mb-2">${escapeHtml(m.Year || "—")} • ${escapeHtml(m.Type || "—")}</div>
          <div class="mb-2"><span class="badge text-bg-dark">${escapeHtml(m.Ubication || "—")}</span></div>
          <p class="card-text text-muted truncate-2">${escapeHtml(m.description || "")}</p>
        </div>
        <div class="card-footer d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm flex-fill" data-action="details" data-id="${m.imdbID}"><i class="bi bi-eye me-1"></i> Detalles</button>
          <button class="btn btn-outline-secondary btn-sm" data-action="edit" data-id="${m.imdbID}"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-outline-danger btn-sm" data-action="delete" data-id="${m.imdbID}" data-title="${escapeHtml(m.Title || "")}"><i class="bi bi-trash3"></i></button>
        </div>
      </div>
    `;
    gridMovies.appendChild(col);
  }
  // Attach events
  gridMovies.querySelectorAll("[data-action='details']").forEach(btn => {
    btn.addEventListener("click", onClickDetails);
  });
  gridMovies.querySelectorAll("[data-action='edit']").forEach(btn => {
    btn.addEventListener("click", onClickEdit);
  });
  gridMovies.querySelectorAll("[data-action='delete']").forEach(btn => {
    btn.addEventListener("click", onClickDelete);
  });
}

function renderPagination(){
  const total = filteredList.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  pagination.innerHTML = "";
  if(pages <= 1){ return; }
  const mkItem = (label, page, disabled=false, active=false) => {
    const li = document.createElement("li");
    li.className = `page-item ${disabled ? "disabled": ""} ${active ? "active": ""}`;
    const a = document.createElement("a");
    a.className = "page-link";
    a.href = "#";
    a.textContent = label;
    a.addEventListener("click", (e)=>{
      e.preventDefault();
      if(!disabled){
        currentPage = page;
        renderGrid();
        renderPagination();
        window.scrollTo({ top: document.querySelector("main").offsetTop - 24, behavior: "smooth" });
      }
    });
    li.appendChild(a);
    return li;
  };
  pagination.appendChild(mkItem("«", 1, currentPage===1));
  pagination.appendChild(mkItem("‹", Math.max(1, currentPage-1), currentPage===1));
  for(let p = 1; p<= pages; p++){
    if(p === 1 || p === pages || Math.abs(p - currentPage) <= 1){
      pagination.appendChild(mkItem(String(p), p, false, currentPage===p));
    }else if(Math.abs(p - currentPage) === 2){
      const li = document.createElement("li");
      li.className = "page-item disabled";
      li.innerHTML = `<span class="page-link">…</span>`;
      pagination.appendChild(li);
    }
  }
  pagination.appendChild(mkItem("›", Math.min(pages, currentPage+1), currentPage===pages));
  pagination.appendChild(mkItem("»", pages, currentPage===pages));
}

// Events
formFilters.addEventListener("submit", (e)=>{
  e.preventDefault();
  loadList();
});
btnClearFilters.addEventListener("click", ()=>{
  filterTitle.value = "";
  filterUbication.value = "";
  filterId.value = "";
  loadList();
});
btnRefresh.addEventListener("click", ()=> loadList());
selectSort.addEventListener("change", ()=> applySortAndRender());
selectPerPage.addEventListener("change", ()=> applySortAndRender());

document.getElementById("btnOpenCreate").addEventListener("click", ()=>{
  modalUpsertTitle.textContent = "Nueva película";
  formUpsert.reset();
  upEstado.checked = true;
  upImdbID.readOnly = false;
});

// Form validation + submit (POST/PUT)
formUpsert.addEventListener("submit", async (e)=>{
  e.preventDefault();
  e.stopPropagation();
  if(!formUpsert.checkValidity()){
    formUpsert.classList.add("was-validated");
    return;
  }
  const payload = {
    imdbID: upImdbID.value.trim(),
    Title: upTitle.value.trim(),
    Year: upYear.value.trim(),
    Type: upType.value.trim(),
    Poster: upPoster.value.trim(),
    Estado: !!upEstado.checked,
    description: upDescription.value.trim(),
    Ubication: upUbication.value.trim(),
  };
  const isEdit = upImdbID.readOnly; // when editing we set it readOnly
  const url = isEdit ? buildQuery({ imdbID: payload.imdbID }) : API_BASE;
  const method = isEdit ? "PUT" : "POST";
  try{
    showSpinner(true);
    await apiFetch(url, { method, body: JSON.stringify(payload) });
    showAlert("success", `Película ${isEdit ? "actualizada" : "creada"} correctamente.`);
    modalUpsert.hide();
    await loadList();
  }catch(err){
    showAlert("danger", `Error al ${isEdit ? "actualizar" : "crear"}: <br><code>${err.message}</code>`);
  }finally{
    showSpinner(false);
  }
});

function onClickDetails(e){
  const id = e.currentTarget.dataset.id;
  const item = currentList.find(m => String(m.imdbID) === String(id));
  if(!item){
    showAlert("warning", "Elemento no encontrado.");
    return;
  }
  detPoster.src = sanitizeUrl(item.Poster);
  detTitle.textContent = item.Title || "Sin título";
  detYear.textContent = item.Year || "—";
  detType.textContent = item.Type || "—";
  detUbication.textContent = item.Ubication || "—";
  detDescription.textContent = item.description || "";
  modalDetails.show();
}

function onClickEdit(e){
  const id = e.currentTarget.dataset.id;
  const item = currentList.find(m => String(m.imdbID) === String(id));
  if(!item){
    showAlert("warning", "Elemento no encontrado.");
    return;
  }
  modalUpsertTitle.textContent = "Editar película";
  upImdbID.value = item.imdbID || "";
  upImdbID.readOnly = true;
  upTitle.value = item.Title || "";
  upYear.value = (item.Year || "");
  upType.value = item.Type || "";
  upUbication.value = item.Ubication || "";
  upPoster.value = item.Poster || "";
  upDescription.value = item.description || "";
  upEstado.checked = !!item.Estado;
  modalUpsert.show();
}

function onClickDelete(e){
  const id = e.currentTarget.dataset.id;
  const title = e.currentTarget.dataset.title || "";
  deleteTargetId = id;
  delTitle.textContent = `${title} (ID ${id})`;
  modalDelete.show();
}

btnConfirmDelete.addEventListener("click", async ()=>{
  if(!deleteTargetId) return;
  const url = buildQuery({ imdbID: deleteTargetId });
  try{
    showSpinner(true);
    await apiFetch(url, { method: "DELETE" });
    showAlert("success", "Película eliminada.");
    modalDelete.hide();
    deleteTargetId = null;
    await loadList();
  }catch(err){
    showAlert("danger", `Error al eliminar: <br><code>${err.message}</code>`);
  }finally{
    showSpinner(false);
  }
});

// Helpers
function escapeHtml(str){
  return String(str||"").replace(/[&<>"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
  }[s]));
}
function sanitizeUrl(url){
  try{
    const u = new URL(url);
    return u.toString();
  }catch{
    return "https://via.placeholder.com/600x900?text=Sin+Poster";
  }
}

// Init
(async function init(){
  await loadList();
})();