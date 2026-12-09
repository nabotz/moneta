import { Camera, CameraView } from 'expo-camera'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { useFocusEffect, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Image, Linking, Text, View } from 'react-native'

import { getSampleScan, isMockApi } from '@/features/api/data-access/moneta-api'
import { useCatalog, useScan } from '@/features/api/data-access/use-moneta-api'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { typography } from '@/theme/typography'

import {
  loadSamplePhoto,
  prepareScanPhoto,
  removeScanCacheFile,
  sampleImage,
  samplePhotoLicense,
  samplePhotoSource,
} from '../data-access/scan-photo'
import type { ScanPhoto } from '../util/scan-image'
import { scanAssetRoute, scanDemoRoute } from '../util/scan-results'
import { createScanUpload, type ScanUploadState } from '../util/scan-upload'
import { ScanUiResults, type ScanUiResultsProps } from './scan-ui-results'

export function ScanFeatureEntry() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const mode = modeForCluster(cluster.id)
  const { mutateAsync, reset } = useScan()
  const [upload] = useState(createScanUpload)
  const [state, setState] = useState<ScanUploadState>({ status: 'idle' })
  const [photo, setPhoto] = useState<ScanPhoto>()

  useEffect(() => () => upload.invalidate(), [upload])
  useEffect(() => {
    if (photo && photo.source !== 'sample') return () => removeScanCacheFile(photo.uri)
  }, [photo])

  function submit(selected: ScanPhoto) {
    void upload.run(selected, {
      isSampleData: isMockApi,
      prepare: prepareScanPhoto,
      send: mutateAsync,
      update: setState,
    })
  }

  function startOver() {
    upload.invalidate()
    reset()
    setState({ status: 'idle' })
    setPhoto(undefined)
  }

  if (!photo) {
    return (
      <ScanSourcePicker
        onPhoto={(selected) => {
          setPhoto(selected)
          if (selected.source === 'sample') submit(selected)
        }}
      />
    )
  }

  if (state.status === 'success') {
    const { result, isSampleData } = state
    const canBuy = result.companies.some(({ assetId }) => scanDemoRoute(result, mode, assetId))
    const props: ScanUiResultsProps = {
      photoUri: photo.uri,
      photoCredit: photo.source === 'sample' ? <SampleCredit /> : undefined,
      result,
      isSampleData,
      onOpenAsset(assetId) {
        const route = scanAssetRoute(result, assetId)
        if (route) router.push(route)
      },
      onBuyDemo: canBuy
        ? (assetId) => {
            const route = scanDemoRoute(result, mode, assetId)
            if (route) router.push(route)
          }
        : undefined,
      onScanAgain: startOver,
    }

    return !result.companies.length && result.fallback?.assetIds.length ? (
      <ScanFallbackResults {...props} />
    ) : (
      <ScanUiResults {...props} />
    )
  }

  const canSubmit = !isMockApi || photo.source === 'sample'
  const busy = state.status === 'preparing' || state.status === 'uploading'
  const message = {
    idle: canSubmit ? undefined : 'This build uses sample results. Try the bundled photo to see how Scan works.',
    preparing: 'Preparing your photo…',
    uploading: isMockApi ? 'Loading sample results…' : 'Finding companies in your photo…',
    error: state.status === 'error' ? state.message : undefined,
  }[state.status]

  return (
    <ShellUiPage contentClassName="gap-3" contentContainerClassName="py-4">
      <ScanPhotoPreview uri={photo.uri} />
      {photo.source === 'sample' ? <SampleCredit /> : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
          {message}
        </Text>
      ) : null}
      {state.status === 'idle' && canSubmit ? <ScanPrivacy /> : null}
      {canSubmit && (busy || state.status === 'idle' || (state.status === 'error' && state.retryable)) ? (
        <ScanButton disabled={busy} onPress={() => submit(photo)}>
          {busy ? 'Scanning photo' : state.status === 'error' ? 'Retry scan' : 'Scan photo'}
        </ScanButton>
      ) : null}
      {state.status === 'error' && mode === 'demo' && photo.source === 'sample' && !isMockApi ? (
        <ScanButton
          secondary
          onPress={() => {
            const sample = getSampleScan()
            const companies = sample.companies.filter(({ assetId }) => assetId === 'apple')
            setState({ status: 'success', result: { ...sample, companies }, isSampleData: true })
          }}
        >
          View saved sample result
        </ScanButton>
      ) : null}
      <ScanButton secondary onPress={startOver}>
        Choose another photo
      </ScanButton>
    </ShellUiPage>
  )
}

function ScanFallbackResults(props: ScanUiResultsProps) {
  const catalog = useCatalog({ currency: 'usd' })
  const catalogNames = Object.fromEntries((catalog.data?.data ?? []).map(({ id, name }) => [id, name]))
  return <ScanUiResults {...props} catalogNames={catalogNames} />
}

function ScanSourcePicker({ onPhoto }: { onPhoto(photo: ScanPhoto): void }) {
  const camera = useRef<CameraView>(null)
  const active = useRef<symbol | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [settings, setSettings] = useState(false)
  const [notice, setNotice] = useState<string>()

  useFocusEffect(
    useCallback(() => {
      const appState = AppState.addEventListener('change', (next) => {
        if (next !== 'active') setCameraOpen(false)
      })
      return () => {
        appState.remove()
        active.current = undefined
        setBusy(false)
        setCameraOpen(false)
      }
    }, []),
  )

  async function choose(action: (current: () => boolean) => Promise<void>, failure: string) {
    if (active.current) return
    const operation = Symbol()
    active.current = operation
    const current = () => active.current === operation
    setBusy(true)
    setNotice(undefined)
    setSettings(false)
    try {
      await action(current)
    } catch {
      if (current()) setNotice(failure)
    } finally {
      if (current()) {
        active.current = undefined
        setBusy(false)
      }
    }
  }

  function openCamera() {
    void choose(async (current) => {
      let permission = await Camera.getCameraPermissionsAsync()
      if (current() && !permission.granted && permission.canAskAgain) {
        permission = await Camera.requestCameraPermissionsAsync()
      }
      if (!current()) return
      if (!permission.granted) {
        setNotice('Camera access is off. Use the gallery, try the sample or allow camera access in Settings.')
        setSettings(!permission.canAskAgain)
        return
      }
      setCameraReady(false)
      setCameraOpen(true)
    }, 'The camera is unavailable. Choose a gallery photo or try the sample.')
  }

  function takePhoto() {
    const view = camera.current
    if (!view || !cameraReady) return
    void choose(async (current) => {
      const picture = await view.takePictureAsync({ quality: 0.9, exif: false })
      if (current() && camera.current === view) onPhoto({ source: 'camera', uri: picture.uri })
      else removeScanCacheFile(picture.uri)
    }, 'The camera could not take a photo. Try again or use the gallery.')
  }

  function openGallery() {
    void choose(async (current) => {
      const selection = await launchImageLibraryAsync({ mediaTypes: ['images'], exif: false })
      if (selection.canceled) return
      const { uri } = selection.assets[0]
      if (current()) onPhoto({ uri, source: 'gallery' })
      else removeScanCacheFile(uri)
    }, 'The gallery could not open this photo. Try another image or use the sample.')
  }

  function openSample() {
    void choose(async (current) => {
      const sample = await loadSamplePhoto()
      if (current()) onPhoto(sample)
    }, 'The sample photo could not open. Try again.')
  }

  return (
    <ShellUiPage contentClassName="gap-3" contentContainerClassName="py-4">
      {cameraOpen ? (
        <View className="overflow-hidden rounded-xl bg-surface" style={{ aspectRatio: 3 / 4 }}>
          <CameraView
            ref={camera}
            mode="picture"
            facing="back"
            onCameraReady={() => setCameraReady(true)}
            onMountError={() => {
              setCameraOpen(false)
              setNotice('The camera is unavailable. Choose a gallery photo or try the sample.')
            }}
            style={{ flex: 1 }}
          />
        </View>
      ) : (
        <>
          <ScanPhotoPreview />
          <SampleCredit />
          <Text className="text-foreground" style={typography.title}>
            Point at something you use
          </Text>
          <ScanPrivacy />
          <ScanButton onPress={openSample} disabled={busy}>
            Try a sample photo
          </ScanButton>
        </>
      )}
      {notice ? (
        <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
          {notice}
        </Text>
      ) : null}
      {settings ? (
        <ScanButton
          secondary
          onPress={() =>
            void Linking.openSettings().catch(() => setNotice('Open Android Settings to allow camera access.'))
          }
        >
          Open Android settings
        </ScanButton>
      ) : null}
      <View className="flex-row flex-wrap justify-between gap-2">
        {cameraOpen ? (
          <>
            <ScanButton onPress={takePhoto} disabled={busy || !cameraReady}>
              {busy ? 'Taking photo' : 'Take photo'}
            </ScanButton>
            <ScanButton secondary onPress={() => setCameraOpen(false)} disabled={busy}>
              Close camera
            </ScanButton>
          </>
        ) : (
          <>
            <ScanButton secondary onPress={openCamera} disabled={busy}>
              Open camera
            </ScanButton>
            <ScanButton secondary onPress={openGallery} disabled={busy}>
              Choose from gallery
            </ScanButton>
          </>
        )}
      </View>
      {busy && !cameraOpen ? (
        <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.label}>
          Opening photo…
        </Text>
      ) : null}
    </ShellUiPage>
  )
}

function ScanPrivacy() {
  return (
    <Text className="text-muted" style={typography.label}>
      {isMockApi
        ? 'This build uses sample results. Photos stay on this device.'
        : 'Moneta sends scanned photos to Google Gemini. If Gemini is unavailable, Moneta may use Cloudflare Workers AI. Google may use scans to improve its products. Avoid personal photos.'}
    </Text>
  )
}

function SampleCredit() {
  const [failed, setFailed] = useState(false)
  function open(url: string) {
    void Linking.openURL(url).catch(() => setFailed(true))
  }

  return (
    <View>
      <View className="flex-row flex-wrap items-center gap-x-1">
        <ScanButton secondary onPress={() => open(samplePhotoSource)}>
          Photo by Pang Kakit
        </ScanButton>
        <ScanButton secondary onPress={() => open(samplePhotoLicense)}>
          CC BY-SA 4.0
        </ScanButton>
      </View>
      {failed ? (
        <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.caption}>
          The photo credit link could not open.
        </Text>
      ) : null}
    </View>
  )
}

function ScanPhotoPreview({ uri }: { uri?: string }) {
  return (
    <View className="overflow-hidden rounded-xl bg-default" style={{ aspectRatio: 4 / 3 }}>
      <Image
        accessibilityLabel={uri ? 'Selected photo' : 'Three Apple iPhones'}
        accessible
        resizeMode="contain"
        source={uri ? { uri } : sampleImage}
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  )
}

function ScanButton({
  children,
  disabled,
  onPress,
  secondary,
}: {
  children: ReactNode
  disabled?: boolean
  onPress(): void
  secondary?: boolean
}) {
  return (
    <Button
      className="min-h-12 rounded-xl"
      variant={secondary ? 'ghost' : 'primary'}
      isDisabled={disabled}
      onPress={onPress}
    >
      {children}
    </Button>
  )
}
