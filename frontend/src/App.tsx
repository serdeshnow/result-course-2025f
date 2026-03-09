import { Suspense, use, useActionState, useMemo, useState } from 'react'
import { useFormStatus } from 'react-dom'
import './App.css'

type User = {
  id: number
  name: string
  username: string
  email: string
}

type LoginState = {
  status: 'idle' | 'error' | 'success'
  error?: string
  userPromise?: Promise<User>
}

const initialState: LoginState = {
  status: 'idle',
}

function fetchUserFromApi() {
  return fetch('https://jsonplaceholder.typicode.com/users/1').then((res) => {
    if (!res.ok) {
      throw new Error('Failed to load user')
    }
    return res.json() as Promise<User>
  })
}

function fetchUser() {
  const saved = localStorage.getItem('currentUser')
  if (!saved) {
    return Promise.resolve(null)
  }
  try {
    const parsed = JSON.parse(saved) as User
    return Promise.resolve(parsed)
  } catch {
    localStorage.removeItem('currentUser')
    return Promise.resolve(null)
  }
}

function isValidEmail(value: string) {
  return /\S+@\S+\.\S+/.test(value)
}

async function loginAction(prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '').trim()

  if (!email || !isValidEmail(email)) {
    return { status: 'error', error: 'Please enter a valid email address.' }
  }

  if (!password) {
    return { status: 'error', error: 'Please enter your password.' }
  }

  const userPromise = fetchUserFromApi().then((user) => {
    localStorage.setItem('currentUser', JSON.stringify(user))
    return user
  })

  return { status: 'success', userPromise }
}

function SubmitButton({ locked }: { locked: boolean }) {
  const { pending } = useFormStatus()
  const disabled = pending || locked

  return (
    <button type="submit" disabled={disabled}>
      {pending ? 'Logging in…' : 'Login'}
    </button>
  )
}

function LoginSuccess({ userPromise, onLogout }: { userPromise: Promise<User>; onLogout: () => void }) {
  const user = use(userPromise)

  return (
    <div>
      <p>
        Welcome back, <strong>{user.username}</strong>!
      </p>
      <button type="button" onClick={onLogout}>
        Logout
      </button>
    </div>
  )
}

function AuthWelcome({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <div>
      <p>
        Welcome back, <strong>{user.username}</strong>!
      </p>
      <button type="button" onClick={onLogout}>
        Logout
      </button>
    </div>
  )
}

function LoginFormFields({
  locked,
  status,
  error,
}: {
  locked: boolean
  status: LoginState['status']
  error?: string
}) {
  const { pending } = useFormStatus()
  const effectiveStatus = pending ? 'loading' : status

  return (
    <>
      <label>
        Email
        <input name="email" type="email" placeholder="you@example.com" disabled={locked} />
      </label>
      <label>
        Password
        <input name="password" type="password" placeholder="********" disabled={locked} />
      </label>

      {effectiveStatus === 'error' ? <p>{error}</p> : null}
      {effectiveStatus === 'success' ? <p>Login complete.</p> : null}

      <SubmitButton locked={locked} />
    </>
  )
}

function LoginForm({ onLogout }: { onLogout: () => void }) {
  const [state, formAction] = useActionState(loginAction, initialState)

  const initialUserPromise = useMemo(() => fetchUser(), [])
  const initialUser = use(initialUserPromise) as User | null

  const locked = state.status === 'success'

  const handleLogout = () => {
    localStorage.removeItem('currentUser')
    onLogout()
  }

  return (
    <div>
      <h1>Login</h1>

      {state.status === 'success' && state.userPromise ? (
        <Suspense fallback={<p>Finishing login…</p>}>
          <LoginSuccess userPromise={state.userPromise} onLogout={handleLogout} />
        </Suspense>
      ) : null}

      {initialUser && state.status !== 'success' ? (
        <AuthWelcome user={initialUser} onLogout={handleLogout} />
      ) : null}

      {!initialUser && state.status !== 'success' ? (
        <form action={formAction}>
          <LoginFormFields
            locked={locked}
            status={state.status}
            error={state.error}
          />
        </form>
      ) : null}
    </div>
  )
}

function App() {
  const [resetKey, setResetKey] = useState(0)

  const handleReset = () => {
    setResetKey((value) => value + 1)
  }

  return (
    <Suspense fallback={<p>Loading account…</p>}>
      <LoginForm key={resetKey} onLogout={handleReset} />
    </Suspense>
  )
}

export default App
