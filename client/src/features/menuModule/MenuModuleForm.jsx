import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import { createMenuModule, fetchMenuModule, updateMenuModule } from "../../services/menuModuleService";
import "../../styles/menu-module.css";

function MenuModuleForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState({ module_name: "", module_url: "" });
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!editing) return; let active = true; fetchMenuModule(id).then(r => { if (active) setForm({ module_name: r.data.module_name || "", module_url: r.data.module_url || "" }); }).catch(e => { if (active) setError(e.response?.data?.message || "Failed to load Menu Module."); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [id, editing]);
  const change = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const submit = async e => { e.preventDefault(); setError(""); const name = form.module_name.trim(); const url = form.module_url.trim(); if (name.length < 2 || name.length > 100) return setError("Module Name must be between 2 and 100 characters."); if (!url || url.length > 100) return setError("URL is required and must not exceed 100 characters."); if (/^(javascript|data|vbscript):/i.test(url)) return setError("Please enter a valid module URL."); try { setSaving(true); if (editing) await updateMenuModule(id, { module_name: name, module_url: url }); else await createMenuModule({ module_name: name, module_url: url }); navigate("/admin/menu-modules", { state: { notice: editing ? "Data successfully updated." : "Data successfully submitted." } }); } catch (err) { setError(err.response?.data?.message || "Unable to save Menu Module."); } finally { setSaving(false); } };
  return <ModulePageLayout>
    <ModulePageHeader title={editing ? "Edit Menu Module" : "Add Menu Module"} description="Enter the module name and its route/URL." />
    {error && <div className="menu-module-alert error" role="alert">{error}</div>}
    {loading ? <div className="menu-module-panel">Loading Menu Module...</div> : <form className="menu-module-panel menu-module-form" onSubmit={submit}>
      <div className="menu-module-panel-title">{editing ? "Edit Menu Module" : "Add Menu Module"}</div>
      <div className="menu-module-field"><label htmlFor="module_name">Module Name <span>*</span></label><input id="module_name" name="module_name" value={form.module_name} onChange={change} placeholder="Enter module name" minLength={2} maxLength={100} required /></div>
      <div className="menu-module-field"><label htmlFor="module_url">URL <span>*</span></label><input id="module_url" name="module_url" value={form.module_url} onChange={change} placeholder="Enter module URL" maxLength={100} required /><small>Enter the module route/slug used by the website.</small></div>
      <div className="menu-module-form-actions"><Button type="submit" loading={saving}>{editing ? "Update" : "Submit"}</Button><Button type="button" variant="secondary" onClick={() => setForm({ module_name: "", module_url: "" })}>Clear</Button><Button type="button" variant="secondary" onClick={() => navigate("/admin/menu-modules")}>Back</Button></div>
    </form>}
  </ModulePageLayout>;
}
export default MenuModuleForm;
