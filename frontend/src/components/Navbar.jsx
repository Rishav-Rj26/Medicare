import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/react'
import logo from '../assets/logo.png'
import { navbarStyles } from '../assets/dummyStyles'

const Navbar = () => {
  return (
    <header className={navbarStyles.navbarContainer}>
      <div className={navbarStyles.contentWrapper}>
        <div className={navbarStyles.flexContainer}>
          <a className={navbarStyles.logoLink} href="/" aria-label="Medicare home">
            <img className={navbarStyles.logoImage} src={logo} alt="" />
            <span className={navbarStyles.logoTitle}>Medicare</span>
          </a>
          <div className={navbarStyles.rightContainer}>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                  type="button"
                >
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  type="button"
                >
                  Sign up
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <UserButton />
            </Show>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
