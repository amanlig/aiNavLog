# Exploration backlog

Deferred ideas and investigations to revisit as aiNavLog develops. These entries are not committed delivery plans. Explicit scope decisions are noted per entry.

## 3D engine maintenance and model creation

- [ ] **Turn engine references and owner photographs into a reusable, labelled 3D maintenance model.**
- **Prototype started December 15, 2026.** The [Perkins 4.108(M) sample](models/Perkins-4.108M-prototype.glb)
  has 25 selectable groups. The [viewer](engine-maintenance-diagrams.md) imports
  named meshes and supports mouse and touch rotation. Electrical stays 2D.
- [ ] Validate the sample against photographs of the installed engine, including
  marinization, gearbox, accessories and side-specific locations. Document a repeatable
  process for creating and importing models of other engines.
- [x] Link a named model group to an existing or new equipment ID.
- [ ] Support manual placement, separate instances of identical parts and multiple anchors
  on a single mesh. Preserve links and service history after restart and allow
  remapping on model replacement. Name matches alone must never merge records.
- [x] Keep labels attached during X, Y, Z and free rotation, upright and readable.
  Hide occluded labels and resolve overlap. Select a part via its label or geometry.
- [x] Match Electrical interactions on both surfaces. Hover shows latest service,
  click or tap opens details, hold edits, and drag rotates without opening an editor.
  Save stays in the editor header.
- [x] Owner verified 3D import and equipment editing on iPhone. The
  [December 18 maintenance update](status/status-2026-12-18.md) was verified on
  Windows 0.1.16 and iOS and Android 1.0.0 build 16.
- [ ] Check the 3D editor at multiple Windows display scales and document
  Android model-specific touch tests.
- [ ] Check offline model backup and restore alongside equipment links and test
  Windows, Android and iOS with the actual engine model.

## Electrical schematic editor and AI assistance

- [ ] **Create, view and edit an electrical schematic linked to equipment maintenance.**
- **Status:** Shelved at the owner's request, November 4, 2026; no delivery date.
- **Revisit when:** The owner explicitly resumes this feature.
- **Proposed scope:** Start with power sources such as batteries and solar panels;
  add equipment and connections, save/reopen the schematic and show linked
  maintenance information. Preserve manual editing independently of AI.
- **Deferred with this feature:** Offline AI assistance and full editor command
  generation. Proposed changes require user review and shared Rust validation before
  SQLite persistence; online transmission requires user authorization.
- **Open decisions:** Editor/graph contracts, equipment links, schema migrations,
  undo/correction, device performance, runtime/model licensing and size, and online
  provider/gateway, authentication, costs and data handling for the full editor.
  No full editor or offline model implementation/selection has been made. Draw.io remains excluded.

Preserve the [architecture discovery in SAD §5.5](../architecture.md#55-electrical-schematic-and-offlineonline-ai-assistance--proposed)
as reference for future scoping. The full editor remains outside active work. On November 4, the owner authorized
an uploaded-image viewer, equipment regions and online AI identification/matching
as a separate maintenance increment; see [implementation](electrical-diagram-maintenance.md).
That work does not resume the full editor or offline model integration.

## In-app version checks and updates

- [ ] **Add Profile → Check for updates.**
- **Status:** Shelved at the owner's request, October 23, 2026; no delivery date.
- **Desired flow:** Check → show current / available version → confirm update →
  download → restart, with useful offline, failure and cancellation states.
- **Investigate:** Expo EAS Update for compatible JavaScript/assets on both platforms;
  native/runtime changes still require new signed store builds. Enabling OTA requires
  an initial native build, runtime compatibility policy and tested release channels.
  Android full-binary updates may use Google Play's in-app update flow; iPhone
  native beta updates continue through TestFlight. Do not promise silent native installs.
- **Done when:** Agreed scope works on physical iPhone/Android, handles no-update,
  offline/error and incompatible-runtime cases, and preserves local preferences/data.

The provisional store-opening Profile item was removed when this work was shelved.
No OTA configuration, publishing or new release build was initiated for this feature.

## CI/CD maintenance todo

Capture actionable workflow notices here as they appear, with a source, next action
and completion evidence. Track informational notices without treating them as failures.

- [ ] **Verify Ubuntu 26.04 runner compatibility.** Added October 20, 2026,
  from the annotation on [Android run 39523673243](https://github.com/amanlig/aiNavLog/actions/runs/39523673243).
  Owner also observed the same notice in the iOS build; this applies to both
  mobile delivery paths and their shared checks.
  GitHub is migrating `ubuntu-latest` from Ubuntu 24.04 to 26.04 between
  October 19 and November 19, 2026; see [runner-images announcement #14748](https://github.com/actions/runner-images/issues/14748).
  Review `.github/workflows/ainavlog-checks.yml`, `ainavlog-android.yml` and
  `ainavlog-ios.yml`. Verify shared checks and EAS CLI invocation on an explicitly
  selected `ubuntu-26.04` runner in a review branch; reuse release evidence when
  available rather than triggering unnecessary signed builds or store submissions.
  Record the actual runner image and passing run links, then decide whether to keep
  `ubuntu-latest` or pin a validated image. If compatibility fails, consider
  `ubuntu-24.04` temporarily and retain a migration follow-up.
  **Done when:** compatibility evidence and the runner-version decision are recorded.

## Maritime positioning and marketing

- **Status:** Planned later; direction agreed October 12, 2026.
- **Revisit when:** Core workflows can be demonstrated and representative operator
  trials can provide evidence; customer discovery may begin earlier.

Align aiNavLog with maritime operational needs, beginning with recognition and
follow-up of developing equipment conditions. Validate the first customer segment,
interview operators, collect physical trial evidence and prepare substantiated
messaging and demonstrations before planning a campaign. Preserve the distinction
between simulator demonstrations, real-device capability and measured user outcomes.

See [maritime alignment and future marketing](research/maritime-risk-alignment.md)
for the ShipIn/NorthStandard relevance assessment and proposed requirements.

**Expected outcome:** An agreed audience, evidence-backed positioning and a separate
marketing project plan. No campaign, external contact or publication is initiated.

## Explore iPhone development and testing workflow

- **Status:** Deferred
- **Added:** 2026-09-30
- **Revisit when:** Preparing the first React Native iPhone prototype.

Evaluate VS Code with Expo EAS cloud builds from the current Windows/WSL environment versus local iOS builds and debugging on a Mac with Xcode. VS Code can remain the primary editor in either workflow.

Compare:

- Physical iPhone installation, signing, and daily testing workflow.
- Native Rust integration and rebuild requirements.
- NMEA 0183 and NMEA 2000 gateway connectivity, starting with simulated instrument observations and progressing to real onboard devices.
- Debugging, offline operation, interrupted connections, and app background behavior.
- Hardware, Apple Developer membership, and cloud-build costs.

**Expected outcome:** Select and document a development setup and a repeatable iPhone testing workflow before implementing the prototype's native integrations.

## Wi-Fi instrument connectivity

- **Status:** Shelved; excluded from beta (confirmed scope decision).
- **Added:** 2026-10-01
- **Revisit when:** After beta, if supported instrument/gateway requirements justify
  an additional transport.

Beta device connectivity is Bluetooth-only. NMEA 0183 and NMEA 2000 encoding and
decoding remain in scope independently of transport. The unimplemented
`WifiAdapter` and `TransportKind::Wifi` were removed from the active Rust API,
tests and class diagrams; no working Wi-Fi integration was removed.

If revisited, evaluate compatible gateways, TCP/UDP transport, discovery,
permissions, reconnect behavior, and iOS/Android support. Define transport framing
and buffering before adding a concrete adapter to the shared transport interfaces.

**Expected outcome:** A separately scoped post-beta proposal backed by gateway
requirements and platform validation. No beta Wi-Fi implementation is planned.

## Orion key setup and physical validation

- **Status:** Shelved at the user's request on 2026-10-02; the Orion is not nearby.
- **Revisit when:** The user has the powered Orion within Bluetooth range.

Defer obtaining the advertisement key, creating `orion.key`, and running physical
reception/accuracy/recovery checks. Do not request the key again until this work is
resumed. Preserve device ID `D4:B3:CB:26:5E:75` and the implemented decoder,
foreground monitor and SQLite store. Software tests pass; physical validation is
still pending. No substitute key or pairing PIN should be used for validation.

See the [October 2 handoff](status/status-2026-10-02.md) for the current continuation point.
