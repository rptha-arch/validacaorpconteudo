import { useState, useEffect, useRef } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────
const PROFILES = ["L.Concept", "Lili Liduário"];

const PROFILE_STYLE = {
  "L.Concept":     { pill: "bg-amber-100 text-amber-800 border border-amber-200",  tab: "border-amber-600 text-amber-700" },
  "Lili Liduário": { pill: "bg-rose-100 text-rose-800 border border-rose-200", tab: "border-rose-500 text-rose-700" },
};

const STATUS = {
  pendente:  { label: "Pendente",   cls: "bg-yellow-50 text-yellow-700 border border-yellow-200" },
  aprovado:  { label: "Aprovado ✓", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  reprovado: { label: "Reprovado ✕",cls: "bg-red-50 text-red-700 border border-red-200" },
};

const PRIORITY = {
  alta:  { label: "Alta",  dot: "bg-red-500",    cls: "bg-red-50 text-red-700 border border-red-200" },
  média: { label: "Média", dot: "bg-orange-400",  cls: "bg-orange-50 text-orange-700 border border-orange-200" },
  baixa: { label: "Baixa", dot: "bg-blue-400",   cls: "bg-blue-50 text-blue-700 border border-blue-200" },
};

const TASK_STATUS = {
  pendente:      { label: "Pendente",      cls: "bg-stone-100 text-stone-500 border border-stone-200" },
  "em andamento":{ label: "Em andamento",  cls: "bg-sky-50 text-sky-700 border border-sky-200" },
  "concluído":   { label: "Concluído",     cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
};

// ─── UTILS ────────────────────────────────────────────────────────
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const compressImage = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!file.type.startsWith("image/")) { resolve(e.target.result); return; }
      const img = new Image();
      img.onload = () => {
        const MAX = 1100, canvas = document.createElement("canvas");
        let w = img.width, h = img.height;
        if (w > MAX) { h = Math.round((h * MAX) / w); w = MAX; }
        if (h > MAX) { w = Math.round((w * MAX) / h); h = MAX; }
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

const readAsURL = (file) =>
  new Promise((resolve) => {
    const r = new FileReader();
    r.onload = (e) => resolve(e.target.result);
    r.readAsDataURL(file);
  });

const store = {
  get: async (k) => { try { return await window.storage.get(k); } catch { return null; } },
  set: async (k, v) => { try { return await window.storage.set(k, v); } catch { return null; } },
  del: async (k) => { try { return await window.storage.delete(k); } catch { return null; } },
};

// ─── FILE VIEWER ──────────────────────────────────────────────────
function FileViewer({ contentId, fileIndex, fileType, className, onClick }) {
  const [src, setSrc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const r = await store.get(`hub_file_${contentId}_${fileIndex}`);
      if (alive) { setSrc(r?.value || null); setLoading(false); }
    })();
    return () => { alive = false; };
  }, [contentId, fileIndex]);

  const base = `${className} rounded-xl`;
  if (loading) return <div className={`${base} bg-stone-100 animate-pulse flex items-center justify-center`}><span className="text-xs text-stone-300">carregando...</span></div>;
  if (!src)    return <div className={`${base} bg-stone-50 flex items-center justify-center`}><span className="text-xs text-stone-300">arquivo não encontrado</span></div>;
  if (fileType?.startsWith("video/") || src.startsWith("data:video"))
    return <video src={src} className={`${base}`} controls />;
  return <img src={src} alt="" className={`${base} object-cover cursor-pointer`} onClick={onClick} />;
}

// ─── MODAL SHELL ──────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(28,24,20,0.55)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div className="bg-white w-full max-w-lg rounded-t-3xl max-h-[92vh] overflow-y-auto p-6 pb-10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-stone-800 text-lg tracking-tight">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 hover:text-stone-700 text-lg leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── SELECT PILL ──────────────────────────────────────────────────
function PillSelect({ value, onChange, options, disabled }) {
  const opt = options[value];
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}
      className={`text-xs px-2.5 py-1 rounded-full font-medium border outline-none cursor-pointer ${opt?.cls} ${disabled ? "cursor-default opacity-80" : ""}`}
      style={{ appearance: "none", WebkitAppearance: "none" }}
    >
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
    </select>
  );
}

// ─── CONTENT CARD ─────────────────────────────────────────────────
function ContentCard({ item, role, onStatusChange, onComment, onDelete, onOpenCarousel }) {
  const st = STATUS[item.status] || STATUS.pendente;
  const ps = PROFILE_STYLE[item.profile] || {};

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 transition-shadow hover:shadow-md">
      {/* header */}
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${ps.pill}`}>{item.profile}</span>
          <span className="text-xs text-stone-400">{item.type === "semana" ? "📅 Semana" : "📦 Gaveta"}{item.date ? ` · ${item.date}` : ""}</span>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0 ${st.cls}`}>{st.label}</span>
      </div>

      {/* caption */}
      {item.caption && <p className="text-sm text-stone-600 mb-3 leading-relaxed">{item.caption}</p>}

      {/* thumbnail(s) */}
      {item.fileCount > 0 && (
        <div className="mb-3 relative inline-block cursor-pointer" onClick={() => onOpenCarousel(0)}>
          <FileViewer contentId={item.id} fileIndex={0} fileType={item.fileTypes?.[0]} className="w-28 h-28" onClick={() => onOpenCarousel(0)} />
          {item.fileCount > 1 && (
            <div className="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-0.5">
              <span>+{item.fileCount - 1}</span><span className="text-white/70">📷</span>
            </div>
          )}
        </div>
      )}

      {/* latest comment */}
      {item.comments?.length > 0 && (
        <div className="mb-3 bg-stone-50 rounded-xl p-3 border border-stone-100">
          <p className="text-xs text-stone-400 mb-1">💬 {item.comments.length} comentário{item.comments.length > 1 ? "s" : ""}</p>
          <p className="text-xs text-stone-500 italic line-clamp-2">"{item.comments[item.comments.length - 1].text}"</p>
        </div>
      )}

      {/* actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => onStatusChange(item.status === "aprovado" ? "pendente" : "aprovado")}
          className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full font-semibold transition-all ${item.status === "aprovado" ? "bg-emerald-500 text-white shadow-sm" : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"}`}
        >✓ Aprovar</button>

        <button
          onClick={() => onStatusChange(item.status === "reprovado" ? "pendente" : "reprovado")}
          className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full font-semibold transition-all ${item.status === "reprovado" ? "bg-red-500 text-white shadow-sm" : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"}`}
        >✕ Reprovar</button>

        <button onClick={onComment} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-stone-200 text-stone-500 hover:bg-stone-50">
          💬 Comentar
        </button>

        {role === "gestora" && (
          <button onClick={onDelete} className="ml-auto p-1.5 text-stone-300 hover:text-red-500 transition-colors">🗑️</button>
        )}
      </div>
    </div>
  );
}

// ─── ACTIVITY CARD ────────────────────────────────────────────────
function ActivityCard({ activity, role, onPriorityChange, onStatusChange, onEdit, onDelete }) {
  const ps = PROFILE_STYLE[activity.profile] || {};

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-3 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="flex-1">
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${ps.pill}`}>{activity.profile}</span>
          <p className="font-semibold text-stone-800 mt-1.5 text-sm">{activity.title}</p>
          {activity.description && <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">{activity.description}</p>}
        </div>
        {role === "gestora" && (
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={onEdit} className="text-stone-300 hover:text-stone-500 text-sm transition-colors">✏️</button>
            <button onClick={onDelete} className="text-stone-300 hover:text-red-500 text-sm transition-colors">🗑️</button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3 mt-3 items-center">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-stone-400">Prioridade</span>
          <PillSelect value={activity.priority || "baixa"} onChange={onPriorityChange} options={PRIORITY} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-stone-400">Status</span>
          <PillSelect value={activity.status || "pendente"} onChange={onStatusChange} options={TASK_STATUS} disabled={role !== "gestora"} />
        </div>
      </div>
    </div>
  );
}

// ─── ADD CONTENT MODAL ────────────────────────────────────────────
function AddContentModal({ onClose, onAdd }) {
  const [profile, setProfile] = useState("L.Concept");
  const [type, setType] = useState("semana");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  const addFiles = (e) => { setFiles((p) => [...p, ...Array.from(e.target.files)]); e.target.value = ""; };
  const removeFile = (i) => setFiles((p) => p.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!files.length) { alert("Adicione pelo menos uma foto ou vídeo."); return; }
    const tooBig = files.find((f) => f.type.startsWith("video/") && f.size > 3.5 * 1024 * 1024);
    if (tooBig) { alert("Vídeos devem ter no máximo 3.5MB. Comprima o arquivo e tente novamente."); return; }
    setSaving(true);
    try { await onAdd({ profile, type, date, caption, files }); }
    catch { alert("Erro ao salvar. Verifique os arquivos e tente novamente."); }
    setSaving(false);
  };

  return (
    <Modal title="Novo Conteúdo" onClose={onClose}>
      <div className="space-y-5">
        {/* Profile */}
        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Perfil</p>
          <div className="flex gap-2 flex-wrap">
            {PROFILES.map((p) => (
              <button key={p} onClick={() => setProfile(p)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${profile === p ? "bg-stone-800 text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}>{p}</button>
            ))}
          </div>
        </div>

        {/* Type */}
        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Tipo</p>
          <div className="flex gap-2">
            {[["semana","📅 Semana"],["gaveta","📦 Gaveta"]].map(([v,l]) => (
              <button key={v} onClick={() => setType(v)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${type === v ? "bg-stone-800 text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}>{l}</button>
            ))}
          </div>
        </div>

        {/* Date */}
        {type === "semana" && (
          <div>
            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Data do post</p>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-stone-400 bg-stone-50" />
          </div>
        )}

        {/* Caption */}
        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Legenda / Contexto</p>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Legenda do post, instrução ou observação..." rows={2} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none resize-none focus:border-stone-400 bg-stone-50" />
        </div>

        {/* Files */}
        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Arquivos</p>
          <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-stone-200 rounded-2xl p-5 text-center cursor-pointer hover:border-stone-400 transition-colors bg-stone-50">
            <p className="text-2xl mb-1">📎</p>
            <p className="text-sm text-stone-500 font-medium">Selecionar fotos ou vídeos</p>
            <p className="text-xs text-stone-300 mt-0.5">Fotos: qualquer tamanho · Vídeos: até 3.5MB</p>
          </div>
          <input ref={fileRef} type="file" multiple accept="image/*,video/*" onChange={addFiles} className="hidden" />

          {files.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {files.map((f, i) => (
                <div key={i} className="relative group">
                  {f.type.startsWith("image/")
                    ? <img src={URL.createObjectURL(f)} alt="" className="w-16 h-16 object-cover rounded-xl border border-stone-100" />
                    : <div className="w-16 h-16 bg-stone-100 rounded-xl flex flex-col items-center justify-center gap-0.5"><span className="text-2xl">🎬</span><span className="text-xs text-stone-400">{(f.size/1024/1024).toFixed(1)}MB</span></div>
                  }
                  <button onClick={() => removeFile(i)} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button onClick={handleSave} disabled={saving} className="w-full bg-stone-800 text-white py-3.5 rounded-2xl font-semibold text-sm disabled:opacity-50 transition-opacity hover:bg-stone-700">
          {saving ? "⏳ Salvando arquivos..." : "Salvar Conteúdo"}
        </button>
      </div>
    </Modal>
  );
}

// ─── ADD/EDIT ACTIVITY MODAL ──────────────────────────────────────
function AddActivityModal({ initial, onClose, onAdd }) {
  const [profile, setProfile] = useState(initial?.profile || "L.Concept");
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [priority, setPriority] = useState(initial?.priority || "média");
  const [status, setStatus] = useState(initial?.status || "pendente");

  const save = () => {
    if (!title.trim()) { alert("Adicione um título."); return; }
    onAdd({ profile, title: title.trim(), description: description.trim(), priority, status });
  };

  const BtnGroup = ({ label, value, set, opts }) => (
    <div>
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">{label}</p>
      <div className="flex gap-2 flex-wrap">
        {opts.map(([v, l]) => (
          <button key={v} onClick={() => set(v)} className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${value === v ? "bg-stone-800 text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}>{l}</button>
        ))}
      </div>
    </div>
  );

  return (
    <Modal title={initial ? "Editar Atividade" : "Nova Atividade"} onClose={onClose}>
      <div className="space-y-5">
        <BtnGroup label="Perfil" value={profile} set={setProfile} opts={PROFILES.map((p) => [p, p])} />

        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Título</p>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Criar reels para lançamento..." className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-stone-400 bg-stone-50" />
        </div>

        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Descrição <span className="normal-case font-normal">(opcional)</span></p>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Detalhes adicionais..." className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none resize-none focus:border-stone-400 bg-stone-50" />
        </div>

        <BtnGroup label="Prioridade" value={priority} set={setPriority} opts={[["baixa","🔵 Baixa"],["média","🟠 Média"],["alta","🔴 Alta"]]} />
        <BtnGroup label="Status" value={status} set={setStatus} opts={[["pendente","Pendente"],["em andamento","Em andamento"],["concluído","Concluído"]]} />

        <button onClick={save} className="w-full bg-stone-800 text-white py-3.5 rounded-2xl font-semibold text-sm hover:bg-stone-700">
          {initial ? "Salvar alterações" : "Adicionar atividade"}
        </button>
      </div>
    </Modal>
  );
}

// ─── COMMENT MODAL ────────────────────────────────────────────────
function CommentModal({ item, role, onClose, onAddComment }) {
  const [text, setText] = useState("");
  const [localItem, setLocalItem] = useState(item);
  useEffect(() => { setLocalItem(item); }, [item]);

  const send = async () => {
    if (!text.trim()) return;
    const c = { text: text.trim(), author: role === "gestora" ? "Gestora" : "Cliente", date: new Date().toISOString() };
    const updated = { ...localItem, comments: [...(localItem.comments || []), c] };
    setLocalItem(updated);
    await onAddComment(text.trim());
    setText("");
  };

  return (
    <Modal title="Comentários" onClose={onClose}>
      <div className="space-y-2.5 max-h-64 overflow-y-auto mb-4 pr-1">
        {!localItem.comments?.length
          ? <p className="text-stone-300 text-sm text-center py-10">Nenhum comentário ainda.</p>
          : localItem.comments.map((c, i) => (
              <div key={i} className="bg-stone-50 rounded-xl p-3 border border-stone-100">
                <div className="flex justify-between items-center mb-1">
                  <span className={`text-xs font-semibold ${c.author === "Gestora" ? "text-amber-700" : "text-rose-600"}`}>{c.author}</span>
                  <span className="text-xs text-stone-300">{new Date(c.date).toLocaleDateString("pt-BR")}</span>
                </div>
                <p className="text-sm text-stone-600 leading-relaxed">{c.text}</p>
              </div>
          ))
        }
      </div>
      <div className="flex gap-2">
        <input
          type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={`${role === "gestora" ? "Gestora" : "Cliente"}: escreva um comentário...`}
          className="flex-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-stone-400 bg-stone-50"
        />
        <button onClick={send} className="bg-stone-800 text-white px-4 rounded-xl text-sm font-medium hover:bg-stone-700">Enviar</button>
      </div>
    </Modal>
  );
}

// ─── CAROUSEL MODAL ───────────────────────────────────────────────
function CarouselModal({ item, initialIndex, onClose }) {
  const [idx, setIdx] = useState(initialIndex);
  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "rgba(12,10,8,0.97)" }} onClick={onClose}>
      <div className="flex justify-between items-center px-5 py-4" onClick={(e) => e.stopPropagation()}>
        <div>
          <p className="text-white/80 text-sm font-medium">{item.profile}</p>
          {item.caption && <p className="text-white/40 text-xs mt-0.5 max-w-xs truncate">{item.caption}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-white/40 text-sm">{idx + 1} / {item.fileCount}</span>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 text-white text-lg flex items-center justify-center hover:bg-white/20">×</button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <FileViewer contentId={item.id} fileIndex={idx} fileType={item.fileTypes?.[idx]} className="max-w-full max-h-full w-full" />
      </div>

      {item.fileCount > 1 && (
        <div className="flex justify-center items-center gap-6 py-5" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} className="text-white text-2xl disabled:opacity-20 w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10">←</button>
          <div className="flex gap-1.5">
            {Array.from({ length: item.fileCount }).map((_, i) => (
              <button key={i} onClick={() => setIdx(i)} className={`rounded-full transition-all ${i === idx ? "bg-white w-4 h-2" : "bg-white/30 w-2 h-2"}`} />
            ))}
          </div>
          <button onClick={() => setIdx((i) => Math.min(item.fileCount - 1, i + 1))} disabled={idx === item.fileCount - 1} className="text-white text-2xl disabled:opacity-20 w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10">→</button>
        </div>
      )}
    </div>
  );
}

// ─── EMPTY STATE ──────────────────────────────────────────────────
function Empty({ emoji, text, sub }) {
  return (
    <div className="bg-white rounded-2xl p-10 text-center border border-stone-100">
      <p className="text-3xl mb-2">{emoji}</p>
      <p className="text-stone-400 text-sm">{text}</p>
      {sub && <p className="text-stone-300 text-xs mt-1">{sub}</p>}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────
export default function ContentApprovalHub() {
  const [role, setRole]                 = useState("gestora");
  const [activeProfile, setActiveProfile] = useState("todos");
  const [activeFilter, setActiveFilter] = useState("Todos");
  const [contents, setContents]         = useState([]);
  const [activities, setActivities]     = useState([]);
  const [loading, setLoading]           = useState(true);

  const [showAddContent,  setShowAddContent]  = useState(false);
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [editActivity,    setEditActivity]    = useState(null);
  const [commentModal,    setCommentModal]    = useState(null);
  const [carouselModal,   setCarouselModal]   = useState(null);

  // ── load ──────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      const cr = await store.get("hub_contents");
      if (cr) setContents(JSON.parse(cr.value));
      const ar = await store.get("hub_activities");
      if (ar) setActivities(JSON.parse(ar.value));
      setLoading(false);
    })();
  }, []);

  const persistContents   = async (c) => { setContents(c);   await store.set("hub_contents",   JSON.stringify(c)); };
  const persistActivities = async (a) => { setActivities(a); await store.set("hub_activities", JSON.stringify(a)); };

  // ── handlers ──────────────────────────────────────────────────
  const handleAddContent = async ({ profile, type, date, caption, files }) => {
    const id = uid();
    for (let i = 0; i < files.length; i++) {
      const data = files[i].type.startsWith("image/") ? await compressImage(files[i]) : await readAsURL(files[i]);
      await store.set(`hub_file_${id}_${i}`, data);
    }
    await persistContents([...contents, {
      id, profile, type, date, caption,
      fileCount: files.length,
      fileTypes: files.map((f) => f.type),
      status: "pendente", comments: [],
      createdAt: new Date().toISOString(),
    }]);
    setShowAddContent(false);
  };

  const handleDeleteContent = async (item) => {
    if (!confirm("Excluir este conteúdo?")) return;
    await persistContents(contents.filter((c) => c.id !== item.id));
    for (let i = 0; i < item.fileCount; i++) await store.del(`hub_file_${item.id}_${i}`);
  };

  const handleStatusChange = async (id, status) =>
    persistContents(contents.map((c) => c.id === id ? { ...c, status } : c));

  const handleAddComment = async (id, text) => {
    const comment = { text, author: role === "gestora" ? "Gestora" : "Cliente", date: new Date().toISOString() };
    const updated = contents.map((c) => c.id === id ? { ...c, comments: [...(c.comments || []), comment] } : c);
    await persistContents(updated);
    setCommentModal(updated.find((c) => c.id === id) || null);
  };

  // ── filter ────────────────────────────────────────────────────
  const visibleContents = contents.filter((c) => {
    if (activeProfile !== "todos" && c.profile !== activeProfile) return false;
    if (activeFilter === "Semana")     return c.type === "semana";
    if (activeFilter === "Gaveta")     return c.type === "gaveta";
    if (activeFilter === "Atividades") return false;
    return true;
  });

  const visibleActivities = activities.filter((a) =>
    activeProfile === "todos" || a.profile === activeProfile
  );

  const showContent    = activeFilter !== "Atividades";
  const showActivities = activeFilter === "Todos" || activeFilter === "Atividades";

  // ── counts for pills ──────────────────────────────────────────
  const countFor = (filter) => {
    if (filter === "Semana")     return contents.filter((c) => c.type === "semana" && (activeProfile === "todos" || c.profile === activeProfile)).length;
    if (filter === "Gaveta")     return contents.filter((c) => c.type === "gaveta" && (activeProfile === "todos" || c.profile === activeProfile)).length;
    if (filter === "Atividades") return visibleActivities.length;
    return visibleContents.length + visibleActivities.length;
  };

  // ── loading ───────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#F5F0EB" }}>
      <div className="text-center"><p className="text-4xl mb-3">✨</p><p className="text-stone-400 text-sm">Carregando hub...</p></div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans" style={{ background: "#F5F0EB" }}>

      {/* ── HEADER ─────────────────────────────────────── */}
      <div className="bg-white shadow-sm sticky top-0 z-30">
        <div className="px-4 pt-4 pb-0">
          <div className="flex items-start justify-between mb-3 gap-2">
            <div>
              <h1 className="text-xl font-bold text-stone-800 tracking-tight">Content Approval Hub</h1>
              <p className="text-xs text-stone-400 mt-0.5">Validação de conteúdos Instagram</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              {/* role switcher */}
              <div className="flex bg-stone-100 rounded-full p-0.5">
                {[["gestora","Gestora"],["cliente","Cliente"]].map(([r,l]) => (
                  <button key={r} onClick={() => setRole(r)} className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-all ${role === r ? "bg-stone-800 text-white shadow-sm" : "text-stone-400"}`}>{l}</button>
                ))}
              </div>
              {role === "gestora" && (
                <button onClick={() => setShowAddContent(true)} className="flex items-center gap-1.5 bg-stone-800 text-white text-xs px-3 py-1.5 rounded-xl font-medium shadow-sm hover:bg-stone-700 transition-colors">
                  <span className="text-base leading-none">+</span> Novo Conteúdo
                </button>
              )}
            </div>
          </div>

          {/* profile tabs */}
          <div className="flex gap-5 border-b border-stone-100">
            {[["todos","Todos"], ...PROFILES.map((p) => [p,p])].map(([val,label]) => {
              const isActive = activeProfile === val;
              const ac = val === "L.Concept" ? "border-amber-600 text-amber-700" : val === "Lili Liduário" ? "border-rose-500 text-rose-700" : "border-stone-700 text-stone-800";
              return (
                <button key={val} onClick={() => setActiveProfile(val)}
                  className={`pb-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${isActive ? ac : "border-transparent text-stone-400"}`}
                >{label}</button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── FILTER PILLS ───────────────────────────────── */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto">
        {[["Todos",""],["Semana","📅 "],["Gaveta","📦 "],["Atividades","🔧 "]].map(([f,icon]) => {
          const n = countFor(f);
          return (
            <button key={f} onClick={() => setActiveFilter(f)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${activeFilter === f ? "bg-stone-800 text-white shadow-sm" : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"}`}
            >
              <span>{icon}{f}</span>
              {n > 0 && <span className={`text-xs rounded-full px-1.5 py-0.5 font-bold leading-none ${activeFilter === f ? "bg-white/20 text-white" : "bg-stone-100 text-stone-500"}`}>{n}</span>}
            </button>
          );
        })}
      </div>

      {/* ── MAIN ───────────────────────────────────────── */}
      <div className="px-4 pb-16 space-y-3">

        {/* content cards */}
        {showContent && (
          visibleContents.length === 0
            ? <Empty emoji="📭" text="Nenhum conteúdo aqui." sub={role === "gestora" ? 'Clique em "+ Novo Conteúdo" para adicionar.' : undefined} />
            : visibleContents.map((item) => (
                <ContentCard key={item.id} item={item} role={role}
                  onStatusChange={(s) => handleStatusChange(item.id, s)}
                  onComment={() => setCommentModal(item)}
                  onDelete={() => handleDeleteContent(item)}
                  onOpenCarousel={(i) => setCarouselModal({ item, index: i })}
                />
              ))
        )}

        {/* activities */}
        {showActivities && (
          <div>
            <div className="flex items-center justify-between py-2">
              <p className="font-semibold text-stone-600 text-sm">🔧 Atividades</p>
              {role === "gestora" && (
                <button onClick={() => setShowAddActivity(true)} className="text-xs bg-stone-800 text-white px-3 py-1 rounded-xl hover:bg-stone-700 transition-colors">+ Adicionar</button>
              )}
            </div>
            {visibleActivities.length === 0
              ? <Empty emoji="📋" text="Nenhuma atividade ainda." sub={role === "gestora" ? 'Clique em "+ Adicionar" para criar.' : undefined} />
              : visibleActivities.map((act) => (
                  <ActivityCard key={act.id} activity={act} role={role}
                    onPriorityChange={(p) => persistActivities(activities.map((a) => a.id === act.id ? { ...a, priority: p } : a))}
                    onStatusChange={(s)  => persistActivities(activities.map((a) => a.id === act.id ? { ...a, status: s } : a))}
                    onEdit={() => setEditActivity(act)}
                    onDelete={async () => { if (!confirm("Excluir atividade?")) return; await persistActivities(activities.filter((a) => a.id !== act.id)); }}
                  />
                ))
            }
          </div>
        )}
      </div>

      {/* ── MODALS ─────────────────────────────────────── */}
      {showAddContent && <AddContentModal onClose={() => setShowAddContent(false)} onAdd={handleAddContent} />}

      {showAddActivity && (
        <AddActivityModal onClose={() => setShowAddActivity(false)} onAdd={async (data) => {
          await persistActivities([...activities, { id: uid(), ...data, createdAt: new Date().toISOString() }]);
          setShowAddActivity(false);
        }} />
      )}

      {editActivity && (
        <AddActivityModal initial={editActivity} onClose={() => setEditActivity(null)} onAdd={async (data) => {
          await persistActivities(activities.map((a) => a.id === editActivity.id ? { ...a, ...data } : a));
          setEditActivity(null);
        }} />
      )}

      {commentModal && (
        <CommentModal item={commentModal} role={role} onClose={() => setCommentModal(null)}
          onAddComment={(text) => handleAddComment(commentModal.id, text)}
        />
      )}

      {carouselModal && (
        <CarouselModal item={carouselModal.item} initialIndex={carouselModal.index} onClose={() => setCarouselModal(null)} />
      )}
    </div>
  );
}
