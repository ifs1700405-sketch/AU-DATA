import { useState, useMemo, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, Copy, EyeOff, X, ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Empty, money } from '../components/ui'
import { typesFor } from '../services/dataTypes'

const NETWORKS = ['MTN', 'Airtel', 'Glo', '9mobile']

const card = 'rounded-2xl border border-navy-100 bg-white p-4 shadow-sm'
const panel = 'rounded-2xl border border-navy-100 bg-navy-50/70 p-4'
const muted = 'text-xs text-navy-500'
const softBtn = 'rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-95'
const chip = (on) =>
  `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
    on ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-200 bg-white text-navy-700 hover:bg-navy-50'
  }`

const EMPTY_PLAN = {
  network: 'MTN',
  plan_type: 'SME',
  plan_name: '',
  validity: '30 days',
  cost_price: '',
  selling_price: '',
  smeplug_plan_id: '',
  selected_provider: 'SMEPlug',
}

const Switch = ({ on, onClick, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={onClick}
    className={`relative h-6 w-11 shrink-0 rounded-full border-0 transition ${on ? 'bg-emerald-500' : 'bg-navy-200'}`}
  >
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
  </button>
)

const PlansPanel = ({ plans, providers = [], onChanged }) => {
  const [search, setSearch] = useState('')
  const [net, setNet] = useState('All')
  const [status, setStatus] = useState('All')
  const [showAdd, setShowAdd] = useState(false)
  const [newPlan, setNewPlan] = useState(EMPTY_PLAN)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dragId, setDragId] = useState(null)
  const [dragOrder, setDragOrder] = useState(null)
  const dragRef = useRef({ start: null })

  const activeProviders = providers.filter((p) => p.is_active)

  const counts = useMemo(() => {
    const active = plans.filter((p) => p.is_active).length
    return { total: plans.length, active, inactive: plans.length - active }
  }, [plans])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return plans
      .filter((p) => net === 'All' || p.network === net)
      .filter((p) => status === 'All' || (status === 'Active' ? p.is_active : !p.is_active))
      .filter((p) => !q || `${p.network} ${p.plan_name} ${p.plan_type || ''} ${p.validity || ''}`.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.network !== b.network) return NETWORKS.indexOf(a.network) - NETWORKS.indexOf(b.network)
        if (dragOrder) return dragOrder.indexOf(a.id) - dragOrder.indexOf(b.id)
        return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || Number(a.selling_price) - Number(b.selling_price)
      })
  }, [plans, search, net, status, dragOrder])

  // Reordering only makes sense when one whole network is on screen
  const canReorder = net !== 'All' && status === 'All' && !search.trim()

  const saveOrder = async (ids) => {
    const updates = []
    ids.forEach((id, i) => {
      const p = plans.find((x) => x.id === id)
      const so = (i + 1) * 10
      if (p && Number(p.sort_order) !== so) updates.push(supabase.from('data_plans').update({ sort_order: so }).eq('id', id))
    })
    if (!updates.length) { setDragOrder(null); return }
    setBusy(true)
    const results = await Promise.all(updates)
    setBusy(false)
    if (results.some((r) => r.error)) {
      toast.error('Could not save the new order')
      setDragOrder(null)
      return
    }
    toast.success('Order saved')
    await onChanged()
    setDragOrder(null)
  }

  // Listen on the whole window while dragging: the card moves in the page as you
  // drag it, and a moving element can lose its own pointer events.
  const live = useRef({})
  live.current = { dragId, dragOrder, saveOrder }

  useEffect(() => {
    if (!dragId) return undefined
    const move = (e) => {
      const { dragId: id, dragOrder: order } = live.current
      if (!id || !order) return
      if (e.clientY < 90) window.scrollBy(0, -14)
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14)
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-plan-id]')
      const overId = el?.getAttribute('data-plan-id')
      if (!overId || overId === id) return
      const next = order.filter((x) => x !== id)
      next.splice(order.indexOf(overId), 0, id)
      live.current.dragOrder = next
      setDragOrder(next)
    }
    const end = () => {
      const { dragOrder: order, saveOrder: save } = live.current
      setDragId(null)
      if (order && order.join(',') !== dragRef.current.start) save(order)
      else setDragOrder(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [dragId])

  const startDrag = (e, id) => {
    if (busy) return
    e.preventDefault()
    const ids = shown.map((p) => p.id)
    dragRef.current = { start: ids.join(',') }
    setDragOrder(ids)
    setDragId(id)
  }

  const nudge = (id, dir) => {
    const ids = shown.map((p) => p.id)
    const i = ids.indexOf(id)
    const j = i + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    setDragOrder(ids)
    saveOrder(ids)
  }

  const nextSort = (network) =>
    plans.filter((p) => p.network === network).reduce((m, p) => Math.max(m, Number(p.sort_order) || 0), 0) + 10

  const setActive = async (ids, value) => {
    if (!ids.length) return
    setBusy(true)
    const { data: changed, error } = await supabase.from('data_plans').update({ is_active: value }).in('id', ids).select('id')
    setBusy(false)
    if (error || !changed || changed.length === 0) { toast.error('Could not update. Make sure you are logged in as admin.'); return }
    toast.success(
      ids.length === 1
        ? value ? 'Plan is now live' : 'Plan hidden from customers'
        : `${ids.length} plans ${value ? 'activated' : 'deactivated'}`
    )
    onChanged()
  }

  const bulk = (value) => {
    const ids = shown.filter((p) => !!p.is_active !== value).map((p) => p.id)
    if (!ids.length) { toast(`Nothing to ${value ? 'activate' : 'deactivate'} here`); return }
    const where = net === 'All' ? 'all networks' : net
    if (!window.confirm(`${value ? 'Activate' : 'Deactivate'} ${ids.length} plan(s) in ${where}?`)) return
    setActive(ids, value)
  }

  const checkPrices = (cost, sell) => {
    if (!(cost >= 0) || !(sell > 0)) { toast.error('Enter valid prices'); return false }
    if (sell < cost) return window.confirm(`Selling price is LOWER than your cost. You will lose ${money(cost - sell)} on each sale. Save anyway?`)
    return true
  }

  const addPlan = async () => {
    const needsId = newPlan.selected_provider === 'SMEPlug'
    if (!newPlan.plan_name.trim() || !newPlan.cost_price || !newPlan.selling_price || (needsId && !newPlan.smeplug_plan_id.trim())) {
      toast.error(needsId ? 'Fill in name, prices and the SMEPlug plan ID' : 'Fill in name, cost price and selling price')
      return
    }
    const cost = parseFloat(newPlan.cost_price)
    const sell = parseFloat(newPlan.selling_price)
    if (!checkPrices(cost, sell)) return
    setBusy(true)
    const { error } = await supabase.from('data_plans').insert({
      network: newPlan.network,
      plan_type: typesFor(newPlan.network).length ? newPlan.plan_type : null,
      plan_name: newPlan.plan_name.trim(),
      data_size: newPlan.plan_name.trim(),
      validity: newPlan.validity.trim(),
      cost_price: cost,
      selling_price: sell,
      smeplug_plan_id: newPlan.smeplug_plan_id.trim() || null,
      selected_provider: newPlan.selected_provider || 'SMEPlug',
      is_active: true,
      sort_order: nextSort(newPlan.network),
    })
    setBusy(false)
    if (error) { toast.error('Could not add plan'); return }
    toast.success('Plan added')
    setNewPlan(EMPTY_PLAN)
    setShowAdd(false)
    onChanged()
  }

  const saveEdit = async () => {
    const e = editing
    if (!e.plan_name.trim()) { toast.error('Plan name is required'); return }
    const cost = parseFloat(e.cost_price)
    const sell = parseFloat(e.selling_price)
    if (!checkPrices(cost, sell)) return
    setBusy(true)
    const { error } = await supabase.from('data_plans').update({
      plan_name: e.plan_name.trim(),
      plan_type: typesFor(e.network).length ? (e.plan_type || 'SME') : null,
      data_size: e.plan_name.trim(),
      validity: (e.validity || '').trim(),
      cost_price: cost,
      selling_price: sell,
      smeplug_plan_id: (e.smeplug_plan_id || '').toString().trim() || null,
      api_price: e.api_price === '' || e.api_price == null ? null : parseFloat(e.api_price),
      selected_provider: e.selected_provider || 'SMEPlug',
      is_active: !!e.is_active,
    }).eq('id', e.id)
    setBusy(false)
    if (error) { toast.error('Could not save changes'); return }
    toast.success('Saved')
    setEditing(null)
    onChanged()
  }

  const duplicate = async (p) => {
    setBusy(true)
    const { error } = await supabase.from('data_plans').insert({
      network: p.network,
      plan_type: p.plan_type,
      plan_name: `${p.plan_name} (copy)`,
      data_size: p.data_size,
      validity: p.validity,
      cost_price: p.cost_price,
      selling_price: p.selling_price,
      smeplug_plan_id: p.smeplug_plan_id,
      amsdata_plan_id: p.amsdata_plan_id,
      api_price: p.api_price,
      selected_provider: p.selected_provider,
      is_active: false,
      sort_order: nextSort(p.network),
    })
    setBusy(false)
    if (error) { toast.error('Could not duplicate'); return }
    toast.success('Copy created (inactive). Edit it, then switch it on.')
    onChanged()
  }

  const remove = async (p) => {
    if (!window.confirm(`Delete ${p.network} ${p.plan_name} for good? To just hide it, switch it off instead.`)) return
    const { error } = await supabase.from('data_plans').delete().eq('id', p.id)
    if (error) { toast.error('Could not delete plan'); return }
    toast.success('Plan deleted')
    onChanged()
  }

  // Set the API price of every plan on screen in one go: your cost + a fixed profit (or clear them)
  const bulkApiPrice = async (clear) => {
    if (!shown.length) return
    let extra = 0
    if (!clear) {
      const v = window.prompt(`API price for the ${shown.length} plan(s) shown = your cost + how many Naira profit?\n(example: 20)`, '20')
      if (v === null) return
      extra = Number(v)
      if (!Number.isFinite(extra) || extra < 0) { toast.error('Enter a number like 20'); return }
    } else if (!window.confirm(`Remove the API price from the ${shown.length} plan(s) shown? They will use the normal selling price.`)) return
    setBusy(true)
    const results = await Promise.all(
      shown.map((p) => supabase.from('data_plans').update({ api_price: clear ? null : Math.round((Number(p.cost_price) + extra) * 100) / 100 }).eq('id', p.id))
    )
    setBusy(false)
    if (results.some((r) => r.error)) { toast.error('Some plans could not be updated'); return }
    toast.success(clear ? 'API prices cleared' : 'API prices set')
    onChanged()
  }

  const profit = (p) => Number(p.selling_price) - Number(p.cost_price)

  return (
    <>
      {/* Summary */}
      <div className="mb-4 grid grid-cols-3 gap-2.5">
        {[
          ['Total plans', counts.total, 'text-navy-900'],
          ['Live', counts.active, 'text-emerald-700'],
          ['Hidden', counts.inactive, counts.inactive ? 'text-red-700' : 'text-navy-900'],
        ].map(([l, v, c]) => (
          <div key={l} className={`${card} !p-3 text-center`}>
            <p className={`text-xl font-extrabold ${c}`}>{v}</p>
            <p className="text-[11px] font-medium text-navy-500">{l}</p>
          </div>
        ))}
      </div>

      {/* Add plan */}
      <div className={`${panel} mb-4`}>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex w-full items-center justify-between border-0 bg-transparent p-0 text-sm font-bold text-navy-900"
        >
          <span className="flex items-center gap-2"><Plus size={16} /> Add new plan</span>
          <ChevronDown size={16} className={`transition ${showAdd ? 'rotate-180' : ''}`} />
        </button>

        {showAdd && (
          <div className="mt-4">
            <div className="grid grid-cols-2 gap-x-3">
              <div className="input-group">
                <label>Network</label>
                <select value={newPlan.network} onChange={(e) => setNewPlan({ ...newPlan, network: e.target.value, plan_type: 'SME' })}>
                  {NETWORKS.map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
              {typesFor(newPlan.network).length > 0 ? (
                <div className="input-group">
                  <label>Plan type</label>
                  <select value={newPlan.plan_type} onChange={(e) => setNewPlan({ ...newPlan, plan_type: e.target.value })}>
                    {typesFor(newPlan.network).map((t) => <option key={t.id} value={t.id}>{t.id}</option>)}
                  </select>
                </div>
              ) : <div />}
              <div className="input-group">
                <label>Plan name</label>
                <input type="text" placeholder="e.g. 1GB" value={newPlan.plan_name} onChange={(e) => setNewPlan({ ...newPlan, plan_name: e.target.value })} />
              </div>
              <div className="input-group">
                <label>Validity</label>
                <input type="text" placeholder="e.g. 30 days" value={newPlan.validity} onChange={(e) => setNewPlan({ ...newPlan, validity: e.target.value })} />
              </div>
              <div className="input-group">
                <label>Cost price (₦)</label>
                <input type="number" placeholder="Your cost" value={newPlan.cost_price} onChange={(e) => setNewPlan({ ...newPlan, cost_price: e.target.value })} />
              </div>
              <div className="input-group">
                <label>Selling price (₦)</label>
                <input type="number" placeholder="Customer pays" value={newPlan.selling_price} onChange={(e) => setNewPlan({ ...newPlan, selling_price: e.target.value })} />
              </div>
            </div>

            {newPlan.cost_price && newPlan.selling_price && (
              <p className={`mb-3 text-xs font-semibold ${parseFloat(newPlan.selling_price) >= parseFloat(newPlan.cost_price) ? 'text-emerald-700' : 'text-red-700'}`}>
                Profit per sale: {money(parseFloat(newPlan.selling_price) - parseFloat(newPlan.cost_price))}
              </p>
            )}

            <div className="input-group">
              <label>Provider for this plan</label>
              <select value={newPlan.selected_provider} onChange={(e) => setNewPlan({ ...newPlan, selected_provider: e.target.value })}>
                <option value="SMEPlug">SMEPlug</option>
                {activeProviders.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>SMEPlug plan ID</label>
              <input type="text" placeholder="e.g. 173" value={newPlan.smeplug_plan_id} onChange={(e) => setNewPlan({ ...newPlan, smeplug_plan_id: e.target.value })} />
            </div>
            <p className={`${muted} mb-4`}>Plan IDs for other providers are set in Providers → Plan IDs.</p>
            <button className="btn-primary" disabled={busy} onClick={addPlan}>Add plan</button>
          </div>
        )}
      </div>

      {/* Search + filters */}
      <div className="relative mb-3">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search plans, e.g. 1GB"
          className="w-full rounded-xl border border-navy-200 bg-white py-3 pl-10 pr-4 text-sm text-navy-900 outline-none placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
        />
      </div>
      <div className="-mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {['All', ...NETWORKS].map((n) => (
          <button key={n} className={chip(net === n)} onClick={() => setNet(n)}>{n}</button>
        ))}
      </div>
      <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {['All', 'Active', 'Inactive'].map((s) => (
          <button key={s} className={chip(status === s)} onClick={() => setStatus(s)}>{s === 'All' ? 'Any status' : s}</button>
        ))}
      </div>

      <p className={`${muted} mb-2`}>
        {canReorder
          ? `Drag the ⋮⋮ handle (or use the arrows) to set the order ${net} customers see on Buy Data.`
          : 'To reorder plans, pick one network above, with no search and "Any status".'}
      </p>

      {/* Bulk actions */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className={muted}>{shown.length} plan{shown.length === 1 ? '' : 's'} shown</p>
        <div className="flex gap-1.5">
          <button disabled={busy} className={softBtn} onClick={() => bulk(true)}>Activate shown</button>
          <button disabled={busy} className={softBtn} onClick={() => bulk(false)}>Deactivate shown</button>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-navy-50 px-3 py-2.5">
        <p className="text-[11px] font-semibold text-navy-700">API price (resellers)</p>
        <div className="flex gap-1.5">
          <button disabled={busy} className={softBtn} onClick={() => bulkApiPrice(false)}>Set for shown</button>
          <button disabled={busy} className={softBtn} onClick={() => bulkApiPrice(true)}>Clear</button>
        </div>
      </div>

      {/* List */}
      {shown.length === 0 ? (
        <Empty title="No plans found" text="Change the filters or add a new plan" />
      ) : (
        <div className="space-y-2">
          {shown.map((p) => {
            const pr = profit(p)
            const isEditing = editing?.id === p.id
            return (
              <div
                key={p.id}
                data-plan-id={p.id}
                className={`${card} ${!p.is_active ? 'bg-navy-50/60' : ''} ${dragId === p.id ? 'scale-[1.02] border-navy-900 shadow-lg ring-2 ring-navy-900/20' : ''}`}
              >
                {!isEditing ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      {canReorder && (
                        <button
                          type="button"
                          aria-label="Drag to reorder"
                          onPointerDown={(e) => startDrag(e, p.id)}
                          style={{ touchAction: 'none' }}
                          className="-ml-1 grid h-9 w-7 shrink-0 cursor-grab place-items-center self-center rounded-lg border-0 bg-transparent p-0 text-navy-300 hover:text-navy-700 active:cursor-grabbing"
                        ><GripVertical size={18} /></button>
                      )}
                      <div className={`min-w-0 flex-1 ${!p.is_active ? 'opacity-60' : ''}`}>
                        <p className="text-[13px] font-semibold text-navy-900">
                          {p.network} · {p.plan_name}
                          {p.plan_type && <span className="ml-1.5 rounded-md bg-navy-100 px-1.5 py-0.5 text-[10px] font-bold text-navy-700">{p.plan_type}</span>}
                          {p.api_code != null && <span className="ml-1.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">Plan ID: {p.api_code}</span>}
                        </p>
                        <p className="mt-0.5 text-xs text-navy-500">
                          Cost {money(p.cost_price)} → Sell {money(p.selling_price)}{p.api_price != null ? ` · API ${money(p.api_price)}` : ''}{' '}
                          <span className={`font-bold ${pr > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                            ({pr >= 0 ? '+' : '-'}{money(Math.abs(pr))})
                          </span>
                        </p>
                        <p className="text-[11px] text-navy-400">
                          {p.validity} · {p.selected_provider || 'SMEPlug'}{p.smeplug_plan_id ? ` · ID ${p.smeplug_plan_id}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Switch on={!!p.is_active} label={`Toggle ${p.plan_name}`} onClick={() => !busy && setActive([p.id], !p.is_active)} />
                        <span className={`text-[10px] font-bold ${p.is_active ? 'text-emerald-700' : 'text-red-700'}`}>
                          {p.is_active ? 'LIVE' : 'HIDDEN'}
                        </span>
                      </div>
                    </div>

                    {!p.is_active && (
                      <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-navy-500">
                        <EyeOff size={12} /> Customers can't see or buy this plan
                      </p>
                    )}
                    {pr <= 0 && (
                      <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">
                        {pr < 0 ? 'You lose money on every sale of this plan' : 'No profit on this plan'}
                      </p>
                    )}

                    <div className="mt-3 flex gap-1.5">
                      <button className={`${softBtn} flex items-center gap-1`} onClick={() => setEditing({ ...p })}><Pencil size={12} /> Edit</button>
                      <button className={`${softBtn} flex items-center gap-1`} disabled={busy} onClick={() => duplicate(p)}><Copy size={12} /> Duplicate</button>
                      {canReorder && (
                        <>
                          <button className={softBtn} disabled={busy} onClick={() => nudge(p.id, -1)} aria-label="Move up"><ChevronUp size={14} /></button>
                          <button className={softBtn} disabled={busy} onClick={() => nudge(p.id, 1)} aria-label="Move down"><ChevronDown size={14} /></button>
                        </>
                      )}
                      <button
                        onClick={() => remove(p)}
                        className="ml-auto grid place-items-center rounded-lg border-0 bg-red-50 px-2.5 text-red-700 transition hover:bg-red-100 active:scale-95"
                        aria-label="Delete plan"
                      ><Trash2 size={14} /></button>
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[13px] font-semibold text-navy-900">Editing: {p.network} · {p.plan_name}</p>
                      <button onClick={() => setEditing(null)} className="border-0 bg-transparent p-1 text-navy-400" aria-label="Close"><X size={16} /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3">
                      <div className="input-group"><label>Plan name</label><input type="text" value={editing.plan_name} onChange={(e) => setEditing({ ...editing, plan_name: e.target.value })} /></div>
                      {typesFor(editing.network).length > 0 && (
                        <div className="input-group"><label>Plan type</label>
                          <select value={editing.plan_type || 'SME'} onChange={(e) => setEditing({ ...editing, plan_type: e.target.value })}>
                            {typesFor(editing.network).map((t) => <option key={t.id} value={t.id}>{t.id}</option>)}
                          </select>
                        </div>
                      )}
                      <div className="input-group"><label>Validity</label><input type="text" value={editing.validity || ''} onChange={(e) => setEditing({ ...editing, validity: e.target.value })} /></div>
                      <div className="input-group"><label>Cost price (₦)</label><input type="number" value={editing.cost_price} onChange={(e) => setEditing({ ...editing, cost_price: e.target.value })} /></div>
                      <div className="input-group"><label>Selling price (₦)</label><input type="number" value={editing.selling_price} onChange={(e) => setEditing({ ...editing, selling_price: e.target.value })} /></div>
                      <div className="input-group"><label>API price (₦)</label><input type="number" placeholder="Same as selling" value={editing.api_price ?? ''} onChange={(e) => setEditing({ ...editing, api_price: e.target.value })} /></div>
                    </div>
                    <div className="input-group">
                      <label>Provider for this plan</label>
                      <select value={editing.selected_provider || 'SMEPlug'} onChange={(e) => setEditing({ ...editing, selected_provider: e.target.value })}>
                        <option value="SMEPlug">SMEPlug</option>
                        {activeProviders.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
                      </select>
                    </div>
                    <div className="input-group">
                      <label>SMEPlug plan ID</label>
                      <input type="text" value={editing.smeplug_plan_id || ''} onChange={(e) => setEditing({ ...editing, smeplug_plan_id: e.target.value })} />
                    </div>
                    <p className={`${muted} mb-3`}>Plan IDs for other providers are set in Providers → Plan IDs.</p>
                    <div className="mb-4 flex items-center justify-between rounded-xl bg-navy-50 px-3.5 py-3">
                      <span className="text-[13px] font-semibold text-navy-900">Show to customers</span>
                      <Switch on={!!editing.is_active} label="Show to customers" onClick={() => setEditing({ ...editing, is_active: !editing.is_active })} />
                    </div>
                    <div className="flex gap-2">
                      <button className="btn-primary flex-1" disabled={busy} onClick={saveEdit}>Save changes</button>
                      <button onClick={() => setEditing(null)} className="flex-1 rounded-xl border border-navy-200 bg-white py-3.5 text-sm font-semibold text-navy-900 transition hover:bg-navy-50">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

export default PlansPanel