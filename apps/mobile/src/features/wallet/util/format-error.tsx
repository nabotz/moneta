import { presentError } from '../../api/util/present-error'

export function formatError(error: unknown) {
  return presentError(error, 'The wallet action did not finish. Try again.').message
}
