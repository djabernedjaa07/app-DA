import React, { useState, useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { Save } from 'lucide-react';

export default function Settings() {
  const { settings, saveSettings, fetchSettings, loading } = useSettingsStore();
  const [formData, setFormData] = useState({
    companyName: '',
    legalForm: '',
    address: '',
    unitName: '',
    rc: '',
    nif: '',
    nis: '',
    tin: '',
    phone: '',
    fax: '',
    logo: '' // We will keep it as a URL/DataURI string for simplicity
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (settings) {
      setFormData({
        companyName: settings.companyName || '',
        legalForm: settings.legalForm || '',
        address: settings.address || '',
        unitName: settings.unitName || '',
        rc: settings.rc || '',
        nif: settings.nif || '',
        nis: settings.nis || '',
        tin: settings.tin || '',
        phone: settings.phone || '',
        fax: settings.fax || '',
        logo: settings.logo || ''
      });
    }
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    await saveSettings(formData as any);
    setSaving(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  if (loading && !settings) {
    return <div className="p-8 text-slate-500 text-sm">Chargement des paramètres...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-full overflow-hidden">
      <h1 className="text-xl font-bold text-slate-800 mb-4 shrink-0">Paramètres de l'entreprise</h1>
      
      <div className="bg-white shadow-sm rounded-lg border border-slate-200 overflow-y-auto flex-1">
        <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-6">
          
          {/* Logo Section */}
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-3">Identité Visuelle</h3>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 border border-slate-300 rounded overflow-hidden flex items-center justify-center bg-slate-50 shrink-0">
                {formData.logo ? (
                  <img src={formData.logo} alt="Logo" className="max-h-full object-contain" />
                ) : (
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Logo</span>
                )}
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:uppercase file:tracking-wider file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                />
                <p className="mt-1 text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Format recommandé : PNG / JPG transparent</p>
              </div>
            </div>
          </div>

          {/* Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 border-b border-slate-100 pb-2">Informations Générales</h3>
              
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Nom de l'entreprise *</label>
                <input required type="text" name="companyName" value={formData.companyName} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>
              
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Forme Juridique</label>
                <input type="text" name="legalForm" value={formData.legalForm} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Adresse Complète</label>
                <textarea name="address" value={formData.address} onChange={handleChange} rows={2} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Unité / Service (Défaut)</label>
                <input type="text" name="unitName" value={formData.unitName} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 border-b border-slate-100 pb-2">Identifiants Légaux & Contact</h3>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">N° RC</label>
                  <input type="text" name="rc" value={formData.rc} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">NIF</label>
                  <input type="text" name="nif" value={formData.nif} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">NIS</label>
                  <input type="text" name="nis" value={formData.nis} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Art. Imp. (TIN)</label>
                  <input type="text" name="tin" value={formData.tin} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Téléphone</label>
                  <input type="text" name="phone" value={formData.phone} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Fax</label>
                  <input type="text" name="fax" value={formData.fax} onChange={handleChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0 bg-white shadow-[0_-10px_10px_-10px_rgba(0,0,0,0.05)]">
            {success && <span className="text-green-600 text-xs font-bold uppercase tracking-wider">Enregistré !</span>}
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded shadow-sm text-sm font-semibold focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
