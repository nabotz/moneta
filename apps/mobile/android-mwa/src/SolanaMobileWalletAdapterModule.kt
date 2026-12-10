// Based on Solana Mobile Wallet Adapter 3.0.2 (Apache-2.0). Modified by Moneta.
package com.solanamobile.mobilewalletadapter.reactnative

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext
import com.solana.mobilewalletadapter.clientlib.protocol.JsonRpc20Client
import com.solana.mobilewalletadapter.clientlib.protocol.MobileWalletAdapterClient
import com.solana.mobilewalletadapter.clientlib.scenario.LocalAssociationIntentCreator
import com.solana.mobilewalletadapter.clientlib.scenario.LocalAssociationScenario
import com.solana.mobilewalletadapter.common.ProtocolContract.METHOD_AUTHORIZE
import com.solana.mobilewalletadapter.common.ProtocolContract.METHOD_REAUTHORIZE
import com.solana.mobilewalletadapter.common.protocol.SessionProperties.ProtocolVersion
import com.solanamobile.mobilewalletadapter.reactnative.JSONSerializationUtils.convertJsonToMap
import com.solanamobile.mobilewalletadapter.reactnative.JSONSerializationUtils.convertMapToJson
import java.util.concurrent.ExecutionException
import java.util.concurrent.Future
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException
import java.util.concurrent.atomic.AtomicReference
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import org.json.JSONObject

class SolanaMobileWalletAdapterModule(reactContext: ReactApplicationContext) :
    SolanaMobileWalletAdapterSpec(reactContext), CoroutineScope {

    private data class SessionState(
        val client: MobileWalletAdapterClient,
        val launch: AssociationLaunch,
    )

    // The Android request and result listener are owned by the main thread.
    private class AssociationLaunch(
        val caller: Activity,
        val requestCode: Int,
        val scenario: LocalAssociationScenario,
        val headlessTaskId: Int,
    ) {
        var needsActivityFinish = false
        var establishment: Future<MobileWalletAdapterClient>? = null
        var cancelled = false
    }

    override val coroutineContext =
        Dispatchers.IO + CoroutineName("SolanaMobileWalletAdapterModuleScope") + SupervisorJob()

    companion object {
        const val NAME = "SolanaMobileWalletAdapter"
        private const val TAG = "SolanaMobileWalletAdapterModule"
        private const val ASSOCIATION_TIMEOUT_MS = 10000
        private const val AUTHORIZATION_TIMEOUT_MS = 20000
        private const val CLIENT_TIMEOUT_MS = 90000
        private const val LAST_REQUEST_CODE = 0xffff
        private const val ASSOCIATION_CANCELLED = "Local association cancelled by user"
        // Use lower 16 bits and never recycle a code within the process, including RN reloads.
        private var nextRequestCode = 0x4d00
    }

    // Used to ensure that you can't start more than one session at a time.
    private val mutex: Mutex = Mutex()
    private val sessionState = AtomicReference<SessionState?>()
    private var activeLaunch: AssociationLaunch? = null

    private val mActivityEventListener: ActivityEventListener =
        object : BaseActivityEventListener() {
            override fun onActivityResult(
                activity: Activity,
                requestCode: Int,
                resultCode: Int,
                data: Intent?
            ) {
                val launch = activeLaunch ?: return
                if (activity !== launch.caller || requestCode != launch.requestCode) return

                // A result after the handshake belongs to the RPC phase of the session.
                if (resultCode == Activity.RESULT_CANCELED && launch.establishment?.isDone == false) {
                    launch.cancelled = true
                    Log.d(TAG, ASSOCIATION_CANCELLED)
                    launch.scenario.close()
                }
                finishHeadlessTask(launch.headlessTaskId)
            }
        }

    private val sessionBackgroundTaskConfig
        get() = HeadlessJsTaskConfig(
            "SolanaMobileWalletAdapterSessionBackgroundTask",
            Arguments.createMap(),
            0,
            true
        )

    init {
        reactContext.addActivityEventListener(mActivityEventListener)
    }

    override fun getName(): String {
        return NAME
    }

    @ReactMethod
    override fun startSession(config: ReadableMap?, promise: Promise): Unit {
        launch {
            mutex.lock()
            Log.d(TAG, "startSession")
            var scenario: LocalAssociationScenario? = null
            var request: AssociationLaunch? = null
            val sessionPropertiesMap = try {
                val uriPrefix = config?.getString("baseUri")?.let { Uri.parse(it) }
                val localAssociation = LocalAssociationScenario(CLIENT_TIMEOUT_MS)
                scenario = localAssociation
                val intent =
                    LocalAssociationIntentCreator.createAssociationIntent(
                        uriPrefix,
                        localAssociation.port,
                        localAssociation.session
                    )
                val establishment = withContext(Dispatchers.Main) {
                    val caller = reactApplicationContext.currentActivity ?: throw NullPointerException(
                        "Could not find a current activity from which to launch a local association"
                    )
                    check(nextRequestCode <= LAST_REQUEST_CODE) { "MWA activity request codes exhausted" }
                    val taskId = HeadlessJsTaskContext.getInstance(reactApplicationContext)
                        .startTask(sessionBackgroundTaskConfig)
                    val walletLaunch = AssociationLaunch(caller, nextRequestCode++, localAssociation, taskId)
                    request = walletLaunch
                    activeLaunch = walletLaunch
                    caller.startActivityForResult(intent, walletLaunch.requestCode)
                    walletLaunch.needsActivityFinish = true
                    localAssociation.start().also { walletLaunch.establishment = it }
                }
                val client = establishment.get(ASSOCIATION_TIMEOUT_MS.toLong(), TimeUnit.MILLISECONDS)
                val walletLaunch = checkNotNull(request)
                withContext(Dispatchers.Main) {
                    // The cancellation result may have arrived just before the handshake completed.
                    if (walletLaunch.cancelled) {
                        throw LocalAssociationScenario.ConnectionFailedException(ASSOCIATION_CANCELLED)
                    }
                    WritableNativeMap().apply {
                        putString(
                            "protocol_version",
                            when (localAssociation.session.sessionProperties.protocolVersion) {
                                ProtocolVersion.LEGACY -> "legacy"
                                ProtocolVersion.V1 -> "v1"
                            }
                        )
                        sessionState.set(SessionState(client, walletLaunch))
                    }
                }
            } catch (e: Throwable) {
                try {
                    teardown(scenario, request)
                } catch (_: Exception) {
                    Log.w(TAG, "Failed to close association after start failure")
                }
                when {
                    request?.cancelled == true -> promise.reject(
                        "Session not established: $ASSOCIATION_CANCELLED",
                        LocalAssociationScenario.ConnectionFailedException(ASSOCIATION_CANCELLED)
                    )
                    e is ActivityNotFoundException -> {
                        Log.e(TAG, "Found no installed wallet that supports the mobile wallet protocol")
                        promise.reject("ERROR_WALLET_NOT_FOUND", e)
                    }
                    e is TimeoutException -> {
                        Log.e(TAG, "Timed out waiting for local association to be ready")
                        promise.reject("Timed out waiting for local association to be ready", e)
                    }
                    else -> {
                        Log.e(TAG, "Failed to start session")
                        promise.reject(e)
                    }
                }
                return@launch
            }
            promise.resolve(sessionPropertiesMap)
        }
    }

    @ReactMethod
    override fun invoke(method: String, params: ReadableMap?, promise: Promise): Unit =
        sessionState.get()?.let { session ->
            val isAuthorization = method == METHOD_AUTHORIZE || method == METHOD_REAUTHORIZE
            val timeout = if (isAuthorization) AUTHORIZATION_TIMEOUT_MS else CLIENT_TIMEOUT_MS
            try {
                val result = session.client
                    .methodCall(method, convertMapToJson(params), timeout)
                    .get() as JSONObject
                promise.resolve(convertJsonToMap(result))
            } catch (e: ExecutionException) {
                val cause = e.cause
                if (cause is JsonRpc20Client.JsonRpc20RemoteException) {
                    val userInfo = Arguments.createMap()
                    userInfo.putInt("jsonRpcErrorCode", cause.code)
                    promise.reject("JSON_RPC_ERROR", cause, userInfo)
                } else if (cause is TimeoutException) {
                    Log.w(TAG, "Timed out waiting for response")
                    if (isAuthorization) {
                        // The JS transaction may still be in the background. Keep its session for endSession.
                        launch(Dispatchers.Main) {
                            if (activeLaunch === session.launch) {
                                activeLaunch = null
                                finishActivityRequest(session.launch)
                            }
                        }
                    }
                    promise.reject("Timed out waiting for response", e)
                } else {
                    throw e
                }
            } catch (e: Throwable) {
                Log.e(TAG, "Failed to invoke wallet method")
                promise.reject(e)
            }
        } ?: throw NullPointerException(
            "Tried to invoke `$method` without an active session"
        )

    @ReactMethod
    override fun endSession(promise: Promise): Unit {
        sessionState.getAndSet(null)?.let { session ->
            launch {
                Log.d(TAG, "endSession")
                try {
                    teardown(session.launch.scenario, session.launch)
                    promise.resolve(true)
                } catch (e: TimeoutException) {
                    Log.e(TAG, "Timed out waiting for local association to close")
                    promise.reject("Failed to end session", e)
                } catch (e: Throwable) {
                    Log.e(TAG, "Failed to end session")
                    promise.reject("Failed to end session", e)
                }
            }
        } ?: throw NullPointerException("Tried to end a session without an active session")
    }

    private suspend fun teardown(scenario: LocalAssociationScenario?, request: AssociationLaunch?) {
        withContext(NonCancellable) {
            try {
                // finishActivity can deliver RESULT_CANCELED. Disarm before closing either side.
                withContext(Dispatchers.Main) {
                    if (activeLaunch === request) activeLaunch = null
                }
                scenario?.close()?.get(ASSOCIATION_TIMEOUT_MS.toLong(), TimeUnit.MILLISECONDS)
            } finally {
                try {
                    withContext(Dispatchers.Main) {
                        if (request != null) {
                            try {
                                finishActivityRequest(request)
                            } finally {
                                finishHeadlessTask(request.headlessTaskId)
                            }
                        }
                    }
                } finally {
                    mutex.unlock()
                }
            }
        }
    }

    // Called on Main after disarming result delivery for this request.
    private fun finishActivityRequest(request: AssociationLaunch) {
        if (!request.needsActivityFinish) return
        request.needsActivityFinish = false
        try {
            request.caller.finishActivity(request.requestCode)
        } catch (_: RuntimeException) {
            Log.w(TAG, "Failed to finish local association activity")
        }
    }

    private fun finishHeadlessTask(taskId: Int) {
        try {
            val context = HeadlessJsTaskContext.getInstance(reactApplicationContext)
            if (context.isTaskRunning(taskId)) context.finishTask(taskId)
        } catch (_: Exception) {
            Log.w(TAG, "Failed to finish headless JS task")
        }
    }
}
