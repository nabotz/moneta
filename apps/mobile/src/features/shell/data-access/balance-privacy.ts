import { atom } from 'nanostores'

// Session-only, shared by Explore and Jar, including focused holdings.
export const balanceHidden = atom(false)
export function toggleBalance() {
  balanceHidden.set(!balanceHidden.get())
}
