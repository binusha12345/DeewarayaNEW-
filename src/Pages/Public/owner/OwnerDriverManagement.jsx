import { useCallback, useEffect, useState } from "react";
import api from "../../../services/api";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  nic: "",
  address: "",
  boatId: "",
};

const OwnerDriverManagement = ({ boats = [] }) => {
  const [drivers, setDrivers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approvingDriverId, setApprovingDriverId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDrivers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/boats/drivers");
      if (!Array.isArray(data)) throw new Error("Driver list response was invalid.");
      setDrivers(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not load drivers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  const updateForm = (setter, field, value) => {
    setter((current) => ({ ...current, [field]: value }));
  };

  const registerDriver = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/boats/drivers", form);
      setNotice(data.message || "Driver invitation sent.");
      setForm(emptyForm);
      await loadDrivers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not register driver.");
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (driver) => {
    setEditingId(driver._id);
    setEditForm({
      name: driver.name || "",
      email: driver.email || "",
      phone: driver.phone || "",
      nic: driver.nic || "",
      address: driver.address || "",
      boatId: driver.boatId?._id || driver.boatId || "",
    });
  };

  const saveDriver = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.put(`/boats/drivers/${editingId}`, editForm);
      setEditingId("");
      await loadDrivers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not update driver.");
    } finally {
      setSaving(false);
    }
  };

  const changeDriverStatus = async (driver) => {
    const accountStatus = driver.accountStatus === "deactivated" ? "active" : "deactivated";
    setError("");
    try {
      await api.patch(`/boats/drivers/${driver._id}/status`, { accountStatus });
      await loadDrivers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not update driver status.");
    }
  };

  const resendInvitation = async (driver) => {
    setError("");
    setNotice("");
    try {
      const { data } = await api.post(`/boats/drivers/${driver._id}/invite`);
      setNotice(data.message || "Activation invitation resent.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not resend invitation.");
    }
  };

  const respondToRegistration = async (driver, decision) => {
    setApprovingDriverId(driver._id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/boats/drivers/${driver._id}/approval`, { decision });
      setNotice(data.message || "Driver registration updated.");
      await loadDrivers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not update driver registration.");
    } finally {
      setApprovingDriverId("");
    }
  };

  const fields = (values, setter) => (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[
        ["name", "Full name", "text"],
        ["email", "Email", "email"],
        ["phone", "Phone (10 digits)", "tel"],
        ["nic", "NIC (12 digits)", "text"],
        ["address", "Address", "text"],
      ].map(([field, label, type]) => (
        <label key={field} className="text-xs font-semibold text-slate-600">
          {label}
          <input
            required
            type={type}
            value={values[field]}
            onChange={(event) => updateForm(setter, field, event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
          />
        </label>
      ))}
      <label className="text-xs font-semibold text-slate-600">
        Assign to boat
        <select
          required
          value={values.boatId}
          onChange={(event) => updateForm(setter, "boatId", event.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-800"
        >
          <option value="">Select a boat</option>
          {boats.map((boat) => (
            <option key={boat._id} value={boat._id}>
              {boat.boatName} ({boat.registrationNumber})
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-cyan-800">Fleet access</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Manage Boat Drivers</h2>
          <p className="mt-1 text-sm text-slate-500">Create driver invitations for boats in your fleet.</p>
        </div>
        <button type="button" onClick={loadDrivers} disabled={loading} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
          Refresh
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <form onSubmit={registerDriver} className="mb-6 rounded-xl bg-slate-50 p-4">
        <h3 className="mb-3 font-semibold text-slate-800">Invite a Boat Driver</h3>
        {boats.length ? fields(form, setForm) : <p className="text-sm text-slate-600">Add a boat to your fleet before registering a driver.</p>}
        <p className="mt-3 text-xs text-slate-500">The driver receives a one-time email invitation to set a password. They cannot sign in until they activate the account.</p>
        <button type="submit" disabled={saving || !boats.length} className="mt-4 rounded-lg bg-cyan-900 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Sending invitation…" : "Register Boat Driver"}
        </button>
      </form>

      <div>
        <h3 className="mb-3 font-semibold text-slate-800">Your Boat Drivers</h3>
        {loading ? (
          <p className="py-4 text-sm text-slate-500" aria-live="polite">Loading drivers…</p>
        ) : drivers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No drivers are registered for your fleet yet.</p>
        ) : (
          <div className="space-y-3">
            {drivers.map((driver) => (
              <article key={driver._id} className="rounded-xl border border-slate-200 p-4">
                {editingId === driver._id ? (
                  <form onSubmit={saveDriver}>
                    {fields(editForm, setEditForm)}
                    <div className="mt-3 flex gap-2">
                      <button disabled={saving} className="rounded-lg bg-cyan-900 px-3 py-2 text-sm font-semibold text-white">Save</button>
                      <button type="button" onClick={() => setEditingId("")} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{driver.name}</p>
                      <p className="text-sm text-slate-600">{driver.email} · {driver.phone}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Boat: {driver.boatId?.boatName || "Not assigned"} · Status: {driver.accountStatus === "approval_pending" ? "Awaiting your approval" : driver.accountStatus || driver.status || "active"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {driver.accountStatus === "approval_pending" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => respondToRegistration(driver, "approved")}
                            disabled={approvingDriverId === driver._id}
                            className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => respondToRegistration(driver, "rejected")}
                            disabled={approvingDriverId === driver._id}
                            className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => beginEdit(driver)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Edit</button>
                          {driver.status === "rejected" ? (
                            <span className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Rejected</span>
                          ) : driver.accountStatus === "invited" ? (
                            <button type="button" onClick={() => resendInvitation(driver)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Resend Invite</button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => changeDriverStatus(driver)}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
                            >
                              {driver.accountStatus === "deactivated" ? "Activate" : "Deactivate"}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default OwnerDriverManagement;
