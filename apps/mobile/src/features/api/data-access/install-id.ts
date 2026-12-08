import { createMMKV } from 'react-native-mmkv'
import { randomUUID } from 'react-native-quick-crypto'

const installStorage = createMMKV({ id: 'moneta-install' })
const INSTALL_ID_KEY = 'install-id'

export function getInstallId() {
  const saved = installStorage.getString(INSTALL_ID_KEY)
  if (saved) {
    return saved
  }

  const id = randomUUID()
  installStorage.set(INSTALL_ID_KEY, id)
  return id
}
