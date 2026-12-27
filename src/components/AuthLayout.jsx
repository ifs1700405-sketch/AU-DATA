import { useState, useId } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

export const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-white px-6 pb-8 pt-12">
    <div className="mb-8 flex flex-col items-center text-center">
      <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-navy-900 text-xl font-extrabold tracking-widest text-white shadow-lg shadow-navy-900/25">
        A.U.
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm text-navy-500">{subtitle}</p>}
    </div>

    {children}

    {footer && <p className="mt-auto pt-8 text-center text-sm text-navy-500">{footer}</p>}
  </div>
)

export const Field = ({ label, icon: Icon, password = false, hint, ...props }) => {
  const id = useId()
  const [show, setShow] = useState(false)

  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-navy-600">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
        )}
        <input
          id={id}
          {...props}
          type={password ? (show ? 'text' : 'password') : props.type || 'text'}
          className={`w-full rounded-xl border border-navy-200 bg-white py-3 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10 ${Icon ? 'pl-10' : 'pl-4'} ${password ? 'pr-11' : 'pr-4'}`}
        />
        {password && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 border-0 bg-transparent p-1 text-navy-400 hover:text-navy-700"
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[11px] text-navy-400">{hint}</p>}
    </div>
  )
}

export const SubmitButton = ({ loading, loadingText, children }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {loading && <Loader2 size={18} className="animate-spin" />}
    {loading ? loadingText : children}
  </button>
)