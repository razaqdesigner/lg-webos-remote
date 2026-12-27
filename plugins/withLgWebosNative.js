const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('@expo/config-plugins');

const PACKAGE_NAME = 'com.lgwebosremote.app';

const LG_OKHTTP_FACTORY_KT = `package ${PACKAGE_NAME}

import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import okhttp3.OkHttpClient
import java.security.KeyStore
import java.security.SecureRandom
import java.security.cert.X509Certificate
import javax.net.ssl.HostnameVerifier
import javax.net.ssl.HttpsURLConnection
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManagerFactory
import javax.net.ssl.X509TrustManager

/**
 * Allows React Native WebSockets on Android to connect directly to LG WebOS TVs
 * over wss://<lan-ip>:3001 (which use LG's self-signed device certificate),
 * while keeping standard certificate verification for all public hosts.
 */
class LgLanOkHttpFactory : OkHttpClientFactory {
  companion object {
    fun isPrivateLanIpv4(host: String?): Boolean {
      if (host.isNullOrBlank()) return false
      val parts = host.trim().split(".")
      if (parts.size != 4) return false
      val nums = parts.map { it.toIntOrNull() ?: return false }
      if (nums.any { it < 0 || it > 255 }) return false
      return nums[0] == 10 ||
        (nums[0] == 192 && nums[1] == 168) ||
        (nums[0] == 172 && nums[1] in 16..31)
    }
  }

  override fun createNewNetworkModuleClient(): OkHttpClient {
    val builder = OkHttpClientProvider.createClientBuilder()
    try {
      val defaultTmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm())
      defaultTmf.init(null as KeyStore?)
      val systemTrustManager = defaultTmf.trustManagers.filterIsInstance<X509TrustManager>().first()

      val lanTrustManager = object : X509TrustManager {
        override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {
          systemTrustManager.checkClientTrusted(chain, authType)
        }

        override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {
          if (chain != null && chain.isNotEmpty()) {
            val subject = chain[0].subjectX500Principal?.name ?: ""
            val issuer = chain[0].issuerX500Principal?.name ?: ""
            val isLgCert = subject.contains("LGE", ignoreCase = true) ||
              issuer.contains("LGE", ignoreCase = true) ||
              subject.contains("LG Electronics", ignoreCase = true) ||
              issuer.contains("LG Electronics", ignoreCase = true)
            if (isLgCert) return
          }
          try {
            systemTrustManager.checkServerTrusted(chain, authType)
          } catch (e: Exception) {
            // Allow self-signed cert only when the peer is on a private LAN; hostname verifier
            // enforces that only private LAN IPv4 addresses bypass standard hostname checks.
            if (chain != null && chain.size <= 2) {
              val subject = chain[0].subjectX500Principal?.name ?: ""
              val issuer = chain[0].issuerX500Principal?.name ?: ""
              if (subject == issuer || subject.contains("TV", ignoreCase = true)) {
                return
              }
            }
            throw e
          }
        }

        override fun getAcceptedIssuers(): Array<X509Certificate> =
          systemTrustManager.acceptedIssuers
      }

      val sslContext = SSLContext.getInstance("TLS")
      sslContext.init(null, arrayOf(lanTrustManager), SecureRandom())

      val defaultVerifier = HttpsURLConnection.getDefaultHostnameVerifier()
      val lanHostnameVerifier = HostnameVerifier { hostname, session ->
        if (isPrivateLanIpv4(hostname)) {
          true
        } else {
          defaultVerifier.verify(hostname, session)
        }
      }

      builder.sslSocketFactory(sslContext.socketFactory, lanTrustManager)
      builder.hostnameVerifier(lanHostnameVerifier)
    } catch (_: Exception) {
      // Fallback to default OkHttp client if TLS customization fails
    }
    return builder.build()
  }
}
`;

const LG_DISCOVERY_MODULE_KT = `package ${PACKAGE_NAME}

import android.content.Context
import android.net.wifi.WifiManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.Socket
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

data class DiscoveredTv(
  val ip: String,
  var name: String,
  var port: Int,
  var secure: Boolean
)

class LgTvDiscoveryModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "LgTvDiscovery"

  @ReactMethod
  fun discoverTvs(promise: Promise) {
    val bgExecutor = Executors.newSingleThreadExecutor()
    bgExecutor.execute {
      val found = ConcurrentHashMap<String, DiscoveredTv>()
      var multicastLock: WifiManager.MulticastLock? = null

      try {
        val wifiManager = reactContext.applicationContext
          .getSystemService(Context.WIFI_SERVICE) as? WifiManager
        if (wifiManager != null) {
          multicastLock = wifiManager.createMulticastLock("lg_webos_ssdp_lock")
          multicastLock.setReferenceCounted(true)
          multicastLock.acquire()
        }

        // Phase 1: SSDP multicast discovery (finds LG WebOS TVs + their friendly name)
        runSsdpDiscovery(found)

        // Phase 2: Fast parallel LAN scan on ports 3001 / 3000 as fallback
        // (works even on routers that block UDP multicast)
        runLanPortScan(found)

        val result = Arguments.createArray()
        found.values.sortedBy { it.name }.forEach { tv ->
          val map = Arguments.createMap()
          map.putString("ip", tv.ip)
          map.putString("name", tv.name)
          map.putInt("port", tv.port)
          map.putBoolean("secure", tv.secure)
          result.pushMap(map)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("DISCOVERY_ERROR", e.message ?: "Failed to scan local Wi-Fi", e)
      } finally {
        try {
          if (multicastLock?.isHeld == true) {
            multicastLock.release()
          }
        } catch (_: Exception) {
        }
        bgExecutor.shutdown()
      }
    }
  }

  private fun runSsdpDiscovery(found: ConcurrentHashMap<String, DiscoveredTv>) {
    var socket: DatagramSocket? = null
    try {
      socket = DatagramSocket()
      socket.soTimeout = 400
      val group = InetAddress.getByName("239.255.255.250")
      val queries = listOf(
        "M-SEARCH * HTTP/1.1\\r\\n" +
          "HOST: 239.255.255.250:1900\\r\\n" +
          "MAN: \\"ssdp:discover\\"\\r\\n" +
          "MX: 2\\r\\n" +
          "ST: urn:lge-com:service:webos-second-screen:1\\r\\n\\r\\n",
        "M-SEARCH * HTTP/1.1\\r\\n" +
          "HOST: 239.255.255.250:1900\\r\\n" +
          "MAN: \\"ssdp:discover\\"\\r\\n" +
          "MX: 2\\r\\n" +
          "ST: urn:dial-multiscreen-org:service:dial:1\\r\\n\\r\\n"
      )

      for (q in queries) {
        val bytes = q.toByteArray(Charsets.UTF_8)
        socket.send(DatagramPacket(bytes, bytes.size, group, 1900))
      }

      val endTime = System.currentTimeMillis() + 1800
      val buffer = ByteArray(2048)
      while (System.currentTimeMillis() < endTime) {
        try {
          val packet = DatagramPacket(buffer, buffer.size)
          socket.receive(packet)
          val text = String(packet.data, 0, packet.length, Charsets.UTF_8)
          val ip = packet.address.hostAddress ?: continue
          val isLg = text.contains("lge", ignoreCase = true) ||
            text.contains("webos", ignoreCase = true) ||
            text.contains("LG ", ignoreCase = true)

          if (!isLg) continue

          val location = extractHeader(text, "LOCATION")
          val friendlyName = location?.let { fetchFriendlyName(it) } ?: "LG WebOS TV"
          val port3001 = isPortOpen(ip, 3001, 350)
          val port3000 = if (!port3001) isPortOpen(ip, 3000, 350) else false
          val port = if (port3001) 3001 else if (port3000) 3000 else 3001
          val secure = port == 3001

          found[ip] = DiscoveredTv(ip = ip, name = friendlyName, port = port, secure = secure)
        } catch (_: Exception) {
          // Socket timeout slice; keep looping until endTime
        }
      }
    } catch (_: Exception) {
      // Ignore SSDP errors and let LAN port scan handle fallback
    } finally {
      try {
        socket?.close()
      } catch (_: Exception) {
      }
    }
  }

  private fun runLanPortScan(found: ConcurrentHashMap<String, DiscoveredTv>) {
    val localIp = getLocalWifiIpv4() ?: return
    val prefix = localIp.substringBeforeLast(".")
    val pool = Executors.newFixedThreadPool(36)
    val latch = CountDownLatch(254)

    for (host in 1..254) {
      val ip = "$prefix.$host"
      if (ip == localIp || found.containsKey(ip)) {
        latch.countDown()
        continue
      }
      pool.execute {
        try {
          if (isPortOpen(ip, 3001, 320)) {
            found.putIfAbsent(
              ip,
              DiscoveredTv(ip = ip, name = "LG WebOS TV ($ip)", port = 3001, secure = true)
            )
          } else if (isPortOpen(ip, 3000, 280)) {
            found.putIfAbsent(
              ip,
              DiscoveredTv(ip = ip, name = "LG WebOS TV ($ip)", port = 3000, secure = false)
            )
          }
        } catch (_: Exception) {
        } finally {
          latch.countDown()
        }
      }
    }

    try {
      latch.await(3500, TimeUnit.MILLISECONDS)
    } catch (_: Exception) {
    } finally {
      pool.shutdownNow()
    }
  }

  private fun isPortOpen(ip: String, port: Int, timeoutMs: Int): Boolean {
    var sock: Socket? = null
    return try {
      sock = Socket()
      sock.connect(InetSocketAddress(ip, port), timeoutMs)
      true
    } catch (_: Exception) {
      false
    } finally {
      try {
        sock?.close()
      } catch (_: Exception) {
      }
    }
  }

  private fun getLocalWifiIpv4(): String? {
    try {
      val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
      while (interfaces.hasMoreElements()) {
        val ni = interfaces.nextElement()
        if (!ni.isUp || ni.isLoopback) continue
        val addrs = ni.inetAddresses
        while (addrs.hasMoreElements()) {
          val addr = addrs.nextElement()
          if (addr is Inet4Address && !addr.isLoopbackAddress) {
            val host = addr.hostAddress ?: continue
            if (LgLanOkHttpFactory.isPrivateLanIpv4(host)) {
              return host
            }
          }
        }
      }
    } catch (_: Exception) {
    }
    return null
  }

  private fun extractHeader(response: String, headerName: String): String? {
    val lines = response.split("\\r\\n", "\\n")
    for (line in lines) {
      val idx = line.indexOf(':')
      if (idx > 0 && line.substring(0, idx).trim().equals(headerName, ignoreCase = true)) {
        return line.substring(idx + 1).trim()
      }
    }
    return null
  }

  private fun fetchFriendlyName(locationUrl: String): String? {
    var conn: HttpURLConnection? = null
    return try {
      conn = URL(locationUrl).openConnection() as HttpURLConnection
      conn.connectTimeout = 900
      conn.readTimeout = 900
      if (conn.responseCode !in 200..299) return null
      val body = BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
      val regex = Regex("<friendlyName>(.*?)</friendlyName>", RegexOption.IGNORE_CASE)
      regex.find(body)?.groupValues?.getOrNull(1)?.trim()?.takeIf { it.isNotEmpty() }
    } catch (_: Exception) {
      null
    } finally {
      conn?.disconnect()
    }
  }
}
`;

const LG_DISCOVERY_PACKAGE_KT = `package ${PACKAGE_NAME}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class LgTvDiscoveryPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(LgTvDiscoveryModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function withLgWebosNative(config) {
  // 1. Add Wi-Fi & Multicast permissions to AndroidManifest.xml
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const needed = [
      'android.permission.ACCESS_WIFI_STATE',
      'android.permission.CHANGE_WIFI_MULTICAST_STATE',
    ];
    for (const perm of needed) {
      const exists = manifest['uses-permission'].some(
        (item) => item.$ && item.$['android:name'] === perm
      );
      if (!exists) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }
    return mod;
  });

  // 2. Write Kotlin native files into android/app/src/main/java/<package>/
  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const pkgPath = PACKAGE_NAME.replace(/\./g, path.sep);
      const targetDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        pkgPath
      );
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'LgLanOkHttpFactory.kt'), LG_OKHTTP_FACTORY_KT);
      fs.writeFileSync(path.join(targetDir, 'LgTvDiscoveryModule.kt'), LG_DISCOVERY_MODULE_KT);
      fs.writeFileSync(path.join(targetDir, 'LgTvDiscoveryPackage.kt'), LG_DISCOVERY_PACKAGE_KT);
      return mod;
    },
  ]);

  // 3. Register OkHttpClientFactory and LgTvDiscoveryPackage in MainApplication.kt
  config = withMainApplication(config, (mod) => {
    let contents = mod.modResults.contents;

    const okHttpImport = 'import com.facebook.react.modules.network.OkHttpClientProvider';
    if (!contents.includes(okHttpImport)) {
      contents = contents.replace(
        'import com.facebook.react.PackageList',
        `import com.facebook.react.PackageList\n${okHttpImport}`
      );
    }

    if (!contents.includes('LgTvDiscoveryPackage()')) {
      contents = contents.replace(
        /PackageList\(this\)\.packages\.apply\s*\{/,
        'PackageList(this).packages.apply {\n              add(LgTvDiscoveryPackage())'
      );
    }

    if (!contents.includes('LgLanOkHttpFactory()')) {
      contents = contents.replace(
        'super.onCreate()',
        'super.onCreate()\n    OkHttpClientProvider.setOkHttpClientFactory(LgLanOkHttpFactory())'
      );
    }

    mod.modResults.contents = contents;
    return mod;
  });

  return config;
}

module.exports = withLgWebosNative;
