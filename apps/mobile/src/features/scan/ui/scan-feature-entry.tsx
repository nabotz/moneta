import { Camera, CameraView } from 'expo-camera'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { getSampleScan, isMockApi } from '@/features/api/data-access/moneta-api'
import { useCatalog, useScan } from '@/features/api/data-access/use-moneta-api'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import Animated, { FadeOut, FadeInRight, Easing } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ScanPhotoHeader } from './scan-photo-header'
import { typography } from '@/theme/typography'

import {
  loadSamplePhoto,
  prepareScanPhoto,
  removeScanCacheFile,
  samplePhotoLicense,
  samplePhotoSource,
} from '../data-access/scan-photo'
import type { ScanPhoto } from '../util/scan-image'
import { scanAssetRoute, scanDemoRoute, scanJarRoute } from '../util/scan-results'
import { createScanUpload, type ScanUploadState } from '../util/scan-upload'
import { ScanUiCamera } from './scan-ui-camera'
import { useReduceMotion } from './scan-ui-result-use-reduce-motion'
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

  function showPhoto(content: ReactNode) {
    return (
      <ScanPhotoScreen retake={startOver} expose={photo?.source === 'sample'}>
        {content}
      </ScanPhotoScreen>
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
      onSearch: () => router.push('/explore/search'),
    }

    return showPhoto(<ScanResults {...props} canOpenJar={mode !== undefined} />)
  }

  const canSubmit = !isMockApi || photo.source === 'sample'
  const busy = state.status === 'preparing' || state.status === 'uploading'
  const message = {
    idle: canSubmit ? undefined : 'This build uses sample results. Try the bundled photo to see how Scan works.',
    preparing: 'Preparing your photo…',
    uploading: isMockApi ? 'Loading sample results…' : 'Finding companies in your photo…',
    error: state.status === 'error' ? state.message : undefined,
  }[state.status]

  return showPhoto(
    <ScrollView contentContainerClassName="px-5 pb-6">
      <ScanPhotoHeader title="Scan" retake={startOver} />
      <ScanPhotoPreview crop={busy} uri={photo.uri} />
      <View className="mt-4 gap-3">
        {message ? (
          <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
            {message}
          </Text>
        ) : null}
        {busy && <ShellUiListSkeleton label="Finding companies" />}
        {state.status === 'uploading' && !isMockApi ? <ScanWaitMessage /> : null}
        {state.status === 'idle' && canSubmit ? <ScanPrivacy /> : null}
        {canSubmit && (state.status === 'idle' || (state.status === 'error' && state.retryable)) ? (
          <ShellUiAction label={state.status === 'error' ? 'Retry scan' : 'Scan photo'} onPress={() => submit(photo)} />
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
          {busy ? 'Cancel' : 'Choose another photo'}
        </ScanButton>
        {photo.source === 'sample' ? <SampleCredit /> : null}
      </View>
    </ScrollView>,
  )
}

const push = FadeInRight.withInitialValues({ opacity: 0.22, transform: [{ translateX: 16 }] })
  .duration(220)
  .easing(Easing.bezier(0.2, 0, 0, 1))

function ScanPhotoScreen({ children, retake, expose }: { children: ReactNode; retake(): void; expose: boolean }) {
  const focused = useIsFocused()
  const { isResolved, reduceMotion } = useReduceMotion()
  const { top, bottom } = useSafeAreaInsets()
  return (
    <Modal visible={focused} statusBarTranslucent navigationBarTranslucent onRequestClose={retake}>
      <Animated.View
        entering={push}
        className="flex-1 bg-background"
        style={{ paddingTop: top, paddingBottom: bottom }}
      >
        {children}
        {expose && isResolved && !reduceMotion && <Exposure />}
      </Animated.View>
    </Modal>
  )
}

function Exposure() {
  const [lit, setLit] = useState(true)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setLit(false))
    return () => cancelAnimationFrame(frame)
  }, [])
  return lit ? (
    <Animated.View
      pointerEvents="none"
      exiting={FadeOut.duration(155)}
      style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,.22)' }]}
    />
  ) : null
}

function ScanWaitMessage() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 5_000)
    return () => clearTimeout(timer)
  }, [])

  if (!visible) return null
  return (
    <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
      Still scanning. Hard photos can take about 15 seconds.
    </Text>
  )
}

function ScanResults({ canOpenJar, ...props }: ScanUiResultsProps & { canOpenJar: boolean }) {
  const router = useRouter()
  const catalog = useCatalog({ currency: 'usd' })
  const jarRoute =
    canOpenJar && catalog.isSuccess && catalog.fetchStatus !== 'paused' && !catalog.data.meta.stale
      ? scanJarRoute(props.result, catalog.data.data)
      : undefined
  const catalogNames = props.result.fallback
    ? Object.fromEntries((catalog.data?.data ?? []).map(({ id, name }) => [id, name]))
    : undefined

  return (
    <ScanUiResults
      {...props}
      catalogNames={catalogNames}
      logos={Object.fromEntries((catalog.data?.data ?? []).map(({ id, logoPath }) => [id, logoPath]))}
      onOpenJarDraft={jarRoute ? () => router.push(jarRoute) : undefined}
    />
  )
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
      let focused = true
      function restoreCamera() {
        void Camera.getCameraPermissionsAsync()
          .then((permission) => {
            if (focused && AppState.currentState === 'active' && !active.current && permission.granted) {
              setNotice(undefined)
              setSettings(false)
              setCameraOpen(true)
            }
          })
          .catch(() => undefined)
      }
      restoreCamera()
      const appState = AppState.addEventListener('change', (next) => {
        if (next === 'active') {
          restoreCamera()
        } else {
          setCameraOpen(false)
          setCameraReady(false)
        }
      })
      return () => {
        focused = false
        appState.remove()
        active.current = undefined
        setBusy(false)
        setCameraOpen(false)
        setCameraReady(false)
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
        setSettings(true)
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
    <ScanUiCamera
      camera={camera}
      busy={busy}
      notice={notice}
      open={cameraOpen}
      ready={cameraReady}
      privacy={<ScanPrivacy overCamera />}
      onReady={() => setCameraReady(true)}
      onFailure={() => {
        setCameraOpen(false)
        setCameraReady(false)
        setNotice('The camera is unavailable. Choose a gallery photo or try the sample.')
      }}
      onShutter={cameraOpen ? takePhoto : openCamera}
      onGallery={openGallery}
      onSample={openSample}
      onSettings={
        settings
          ? () => void Linking.openSettings().catch(() => setNotice('Open Android Settings to allow camera access.'))
          : undefined
      }
    />
  )
}

function ScanPrivacy({ overCamera = false }: { overCamera?: boolean }) {
  return (
    <Text
      className={overCamera ? 'text-white' : 'text-muted'}
      style={[typography.caption, overCamera && { fontSize: 13, lineHeight: 19 }]}
    >
      {isMockApi
        ? 'This build uses sample results. Photos stay on this device.'
        : 'Photos may go to Google Gemini and Cloudflare Workers AI. Google may use them to improve its products. Avoid personal photos.'}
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
      <View className="flex-row flex-wrap items-center justify-between gap-x-4">
        <Pressable accessibilityRole="link" className="min-h-12 justify-center" onPress={() => open(samplePhotoSource)}>
          <Text className="text-muted underline" style={typography.caption}>
            Photo by Pang Kakit
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          className="min-h-12 justify-center"
          onPress={() => open(samplePhotoLicense)}
        >
          <Text className="text-muted underline" style={typography.caption}>
            CC BY-SA 4.0
          </Text>
        </Pressable>
      </View>
      {failed ? (
        <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.caption}>
          The photo credit link could not open.
        </Text>
      ) : null}
    </View>
  )
}

function ScanPhotoPreview({ uri, crop }: { uri: string; crop: boolean }) {
  return (
    <View className="overflow-hidden bg-default" style={{ aspectRatio: 4 / 3, borderRadius: 17 }}>
      <Image
        accessibilityLabel="Selected photo"
        accessible
        resizeMode={crop ? 'cover' : 'contain'}
        source={{ uri }}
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
