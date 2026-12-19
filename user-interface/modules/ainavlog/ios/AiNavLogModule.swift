import ExpoModulesCore
// Rust C declarations are exposed by this pod's public ainavlog.h header.
import CoreBluetooth
import Security

// Swift connects Expo to Rust; btleplug owns scanning and CoreBluetooth callbacks.
public class AiNavLogModule: Module {
  private let queue = DispatchQueue(label: "com.ainavlog.bridge")
  private var handle: UInt64 = 0
  private var foreground = true

  private func stop() {
    _ = ainavlog_simulator_stop()
    handle = 0
  }

  public func definition() -> ModuleDefinition {
    Name("AiNavLog")
    AsyncFunction("verifyGoogleSignature") { (pem: String, message: String, signature: String) -> Bool in
      let body = pem.replacingOccurrences(of: "-----BEGIN CERTIFICATE-----", with: "")
        .replacingOccurrences(of: "-----END CERTIFICATE-----", with: "")
      var encoded = signature.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
      while encoded.count % 4 != 0 { encoded += "=" }
      guard let der = Data(base64Encoded: body, options: .ignoreUnknownCharacters),
            let certificate = SecCertificateCreateWithData(nil, der as CFData),
            let key = SecCertificateCopyKey(certificate),
            let bytes = Data(base64Encoded: encoded) else { return false }
      return SecKeyVerifySignature(key, .rsaSignatureMessagePKCS1v15SHA256,
        Data(message.utf8) as CFData, bytes as CFData, nil)
    }
    AsyncFunction("start") { () -> Void in
      guard self.foreground else { throw NSError(domain: "AiNavLog", code: -1, userInfo: [NSLocalizedDescriptionKey: "Open aiNavLog to connect the simulator."]) }
      let directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      let path = directory.appendingPathComponent("bmv-simulator.sqlite3").path
      let result = path.withCString { ainavlog_simulator_start($0, &self.handle) }
      if result != 0 { throw NSError(domain: "AiNavLog", code: Int(result), userInfo: [NSLocalizedDescriptionKey: "Could not open the Bluetooth receiver."]) }
    }.runOnQueue(queue)
    AsyncFunction("stop") { self.stop() }.runOnQueue(queue)
    AsyncFunction("history") { (start: Double, end: Double) -> [[Double]] in
      let directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      let path = directory.appendingPathComponent("bmv-simulator.sqlite3").path
      guard start.isFinite, end.isFinite, start >= 0, end > start, end <= 8_640_000_000_000_000, end-start <= 32*86_400_000 else {
        throw NSError(domain: "AiNavLog", code: -1, userInfo: [NSLocalizedDescriptionKey: "Invalid history range."])
      }
      var rows = [ainavlog_history_point](repeating: ainavlog_history_point(), count: 8192)
      var count = 0
      let result = path.withCString { file in
        "windows-bmv-simulator".withCString { source in
          rows.withUnsafeMutableBufferPointer { buffer in
            ainavlog_history(file, source, Int64(start), Int64(end), buffer.baseAddress, buffer.count, &count)
          }
        }
      }
      guard result == 0 else { throw NSError(domain: "AiNavLog", code: Int(result), userInfo: [NSLocalizedDescriptionKey: "Could not read saved history. Try a shorter range."]) }
      return rows.prefix(count).map { row in
        let sample = row.sample
        return [Double(sample.received_ms), Double(sample.present), sample.house_voltage, sample.house_current, sample.house_charge, sample.starter_voltage, Double(row.segment)]
      }
    }.runOnQueue(queue)
    AsyncFunction("maintenance") { (request: String) -> String in
      let directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      let path = directory.appendingPathComponent("bmv-simulator.sqlite3").path
      var output = [UInt8](repeating: 0, count: 2 * 1024 * 1024)
      var count = 0
      let result = path.withCString { file in
        request.withCString { command in
          output.withUnsafeMutableBufferPointer { buffer in
            ainavlog_maintenance(file, command, buffer.baseAddress, buffer.count, &count)
          }
        }
      }
      guard result == 0 else { throw NSError(domain: "AiNavLog", code: Int(result), userInfo: [NSLocalizedDescriptionKey: "Could not read or save maintenance records."]) }
      return String(decoding: output.prefix(count), as: UTF8.self)
    }.runOnQueue(queue)
    AsyncFunction("snapshot") { () -> [String: Any] in
      let authorization = CBCentralManager.authorization
      var counters = ainavlog_simulator_counters()
      _ = ainavlog_simulator_diagnostics(&counters)
      var sample = ainavlog_electrical_sample()
      var value: Any = NSNull()
      if self.handle != 0 && ainavlog_latest(self.handle, &sample) == 0 {
        func field(_ bit: UInt32, _ number: Double) -> Any { sample.present & bit != 0 ? number as Any : NSNull() }
        value = ["source": "simulated", "receivedAt": Double(sample.received_ms),
          "houseVoltage": field(1, sample.house_voltage), "houseCurrent": field(2, sample.house_current),
          "houseCharge": field(4, sample.house_charge), "starterVoltage": field(8, sample.starter_voltage)] as [String: Any]
      }
      return ["status": Int(ainavlog_simulator_status()), "permissionDenied": authorization == .denied || authorization == .restricted, "sample": value,
        "diagnostics": ["packets": Double(counters.packets), "samples": Double(counters.samples), "sourceChanges": Double(counters.source_changes)]]
    }.runOnQueue(queue)
    OnAppEntersForeground { self.queue.async { self.foreground = true } }
    OnAppEntersBackground { self.queue.async { self.foreground = false; self.stop() } }
    OnDestroy { self.queue.async { self.stop() } }
  }
}
