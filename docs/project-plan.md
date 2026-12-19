# aiNavLog vertical implementation plan

**Confirmed storage decision — October 28, 2026:** SQLite, accessed through Rust `rusqlite` with bundled SQLite, is the local structured database for the 2027 iOS/Android beta. See [ADR-0001](decisions/0001-sqlite-local-storage.md) for scope, current implementation and remaining work. Existing AsyncStorage preferences and protected credential storage remain separate.

**Created:** October 5, 2026. **Schedule rebaselined:** November 21, 2026.
**January 2027 target.** Release the prototype (proof of concept), then develop the
minimum viable product (MVP) as the beta version. Dates use
America/Vancouver. The windows below are planning targets, not delivery promises;
review scope and capacity at each scheduled checkpoint. Public-store release is not scheduled.

**Release terminology:** the current builds are the **proof of concept (POC)**.
The **beta version is the MVP**, a later product stage; internal TestFlight and
Google Play builds of the POC do not by themselves mean the MVP is complete or
ready for beta. MVP scope and acceptance criteria remain to be agreed.

## December 19, 2026 checkpoint

The owner verified the maintenance update on **Windows 0.1.16, iOS 1.0.0 (16)
and Android 1.0.0 (16)**. The [December 18 handoff](status/status-2026-12-18.md)
records the tests, installer checksum and mobile submissions.

The owner [verified Google sign-in](status/status-2026-12-19.md#google-sign-in-verified-on-all-platforms)
on Windows 0.1.20 and on iOS and Android 1.0.0 (17).
**Facebook sign-in comes next.** The December 31 review covers both providers,
session handling and access to existing boat records.
The route log follows on January 4, with a January 15 review of recording,
local storage, playback and location gaps.

**January release scope.** Engine maintenance stays in the prototype. Live
Engine status is deferred. The [DataHub Pro blocker](#engine-telemetry-blocker)
affects future telemetry work only. No exact release day has been set.

![aiNavLog project schedule and open work](images/project-plan-gantt.svg)

[Open the full-size chart](images/project-plan-gantt.svg) · [Review the schedule](#schedule--rebaselined-november-21)

## Proof-of-concept success conditions

| Owner requirement | December 19 assessment | Remaining evidence |
| --- | --- | --- |
| Deploy to iPhone, Android and Windows | **Verified** on all three platforms | Keep the tested builds as the regression baseline. |
| Authenticate with Google and Facebook | **Google verified on all three platforms** | Implement Facebook sign-in and review session handling and local boat record access. |
| Electrical status and maintenance | **Partial**. The 2D maintenance workflow is provisionally accepted. The iPhone received simulated battery readings. | Test Bluetooth recovery, permissions and reading retention across restart and update. Verify Android reception and agree on required hardware evidence. |
| Engine maintenance | **Verified** on all three platforms | Preserve the 3D model, equipment links, calendars and service history. Live readings are outside January scope. |
| Route log | **Planned** | Record, save, reopen and display a route with timestamps and visible gaps. |

All five conditions must pass for the POC to succeed. Route story is a separate
follow-up. The owner still needs to agree on the simulator and hardware evidence
required for Electrical status.

### Maintenance delivered

- Engine opens the [3D viewer](engine-maintenance-diagrams.md) for GLB or binary STL.
  The owner confirmed importing the Perkins 4.108(M) sample and editing equipment
  on iPhone. Named parts can link to existing equipment and its service history.
  Saved 2D Engine diagrams remain accessible separately. Electrical keeps its 2D viewer.
- Calendars cover manufacture, installation, work and next service dates. New work
  defaults to the current equipment. Save errors appear beside the button and
  the saved record appears in that equipment’s history.
- The [model backlog](backlog.md#3d-engine-maintenance-and-model-creation) covers
  validating the illustrative geometry, remapping links and restoring models.
  SQLite backups alone exclude the model and its part links.

The December checkpoint and schedule below take precedence over older dated notes.

## Historical completion checkpoint — October 30

**Where we are:** the native simulator-to-iPhone electrical path works. We are
qualifying failure/recovery and persistence behaviour, rather than still building
the first receiver. Electrical is not yet fully accepted; shared Engine/Electrical maintenance is now implemented in local source, while engine telemetry has not started.

| Workstream | Recorded status | Remaining work |
| --- | --- | --- |
| Desktop/core/UI foundation | Complete: replay → Rust decoder/normalizer → host SQLite → HTTP → Electrical UI; host-tested C bridge | Maintain regression coverage as native work evolves |
| Shared CI and delivery | Both CI delivery paths demonstrated October 20; later native builds delivered through EAS/store testing | Deliberately failing-check demonstration; runner compatibility review; mobile Rust checks |
| iPhone native Electrical | Build 7 (history + separated capture/storage) built and uploaded to TestFlight October 28; build-6 reception/counters previously owner-confirmed | Install/verify build 7; history with existing/new data; receiver regression, disconnect/reconnect, stale/recovery, permissions and restart/update retention |
| Android native Electrical | Code 7 built and submitted to Play internal testing; emulator reaches connected screen after native-link fix | Physical radio acceptance deferred until tablet arrives; lifecycle and persistence checks remain open |
| Local data store — confirmed beta choice | SQLite through bundled Rust rusqlite accepted October 28 for structured beta records; observations/events implemented | Schema 2 equipment/completed-service records and schema-1 migration implemented; attachments, corrections, retention/export/deletion/protection and physical restart/update retention remain open |
| UI and architecture visibility | Home/Electrical share sample state; boat name/appearance persist; SAD §§5.4.1/5.4.3 and both implementation images updated October 28 | History/zoom and shared maintenance implemented in source; new maintenance native delivery/acceptance, attachments/reminders, starter trends/configurable alerts and agreed event/response scope remain unfinished |
| Real BMV / Orion | Decoder support exists; mobile start path deliberately selects public BMV simulator only | Real-device selection/private mobile key setup, hardware interoperability and reference-value comparison |
| Engine telemetry, Route, Authentication, Route story | Planned; no completed vertical-slice acceptance | Dependencies and provisional review dates below |

**October 28 test evidence:** independent broadcaster fixture check passed;
a five-minute Windows BLE run produced repeated `Started` statuses. Owner answered
“yes” to readings appearing and receiver packet/update counters increasing on the
iPhone 13. Installed build was not rechecked today; build 6 is the last recorded
iPhone build. Disconnect/reconnect was proposed next but no result has been
reported. Do not infer the other acceptance checks passed.

Evidence: [October 26 handoff](status/status-2026-10-26.md),
[October 28 checkpoint](status/status-2026-10-28.md),
[phone acceptance checklist](bmv-phone-test.md).

**Today’s objective — finalize device-local storage:** retain SQLite/rusqlite; define the history and maintenance contracts, schema/migrations and storage lifecycle, then implement and verify them. Database choice is settled; feature acceptance remains open.

**Next phone acceptance action:** resume the iPhone disconnect/reconnect check, then stale/recovery,
background/resume, permission/Bluetooth and restart-persistence checks. Android
hardware testing is deferred by owner request while the tablet is unavailable.
No new build or store submission is needed merely to resume these checks.

Visual references: [User Interface implementation view](user-interface-implementation-view.md)
and [Device Interface implementation view](device-interface-implementation-view.md).

## Schedule — rebaselined November 21

Updated December 19. The original windows below distinguish the work completed
from outstanding acceptance checks. Future dates remain provisional.

| Workstream | Window | Review | Outcome or next check |
| --- | --- | --- | --- |
| Electrical and mobile stabilization | Nov 23–Dec 4, 2026 | Dec 4 target | Electrical maintenance provisionally accepted. Radio and lifecycle checks remain open. |
| Engine maintenance | Dec 7–18, 2026 | Dec 18 | Maintenance verified across platforms. Live Engine status is deferred beyond the prototype. |
| Google sign-in | Dec 19, 2026 | Dec 19 | Owner verified sign-in on Windows, iOS and Android. |
| Facebook sign-in and access review | Dec 21, 2026–Jan 1, 2027 | Dec 31 | Test Facebook on all three platforms, recheck Google and review session handling and access to boat records. |
| Route log | Jan 4–15, 2027 | Jan 15 | Review the local recording and replay flow, location permissions and offline limits. |
| Route story | Jan 18–29, 2027 | Jan 29 | Preview and explicitly export or share a story from a saved route. |
| Distribution and CI | Parallel | Each checkpoint | Deployment verified. Check runner compatibility and demonstrate that a failing check blocks delivery. |

The editable schedule uses exclusive end dates. Electrical stabilization shows
its original work window. Remaining Electrical checks have no assigned dates.

```mermaid
gantt
    title aiNavLog — December 19 checkpoint
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    todayMarker off
    section Maintenance
    Electrical stabilization window     :electrical, 2026-11-23, 2026-12-05
    Engine maintenance                  :done, engine, 2026-12-07, 2026-12-19
    Verified on three platforms         :milestone, done, verified, 2026-12-18, 0d
    section Authentication
    Google sign-in verified             :milestone, done, google, 2026-12-19, 0d
    Facebook sign-in and access review  :auth, 2026-12-21, 2027-01-02
    Sign-in review                      :milestone, 2026-12-31, 0d
    section Provisional
    Route log                           :route, 2027-01-04, 2027-01-16
    Route review                        :milestone, 2027-01-15, 0d
    Route story                         :story, 2027-01-18, 2027-01-30
    section Ongoing
    Distribution and CI                 :delivery, 2026-11-23, 2027-01-30
```

### Historical October 16 checkpoint and reason for change

- **Android distribution:** signed 1.0.0/code 1 accepted by Google Play internal
  testing; owner confirmed emulator installation and supplied Home launch evidence.
- **iOS distribution:** Apple membership active; signed 1.0.0/build 1 reached
  TestFlight; owner confirmed physical iPhone 13 installation and passed Electrical
  demo, navigation and close/reopen checks.
- **Electrical integration:** desktop/web replay and host-tested Rust/C bridge
  remain verified. The released mobile demo does not include native Rust/Bluetooth
  reception or phone-local SQLite. The original Oct 16 end-to-end milestone is
  therefore **not complete** and moves to Oct 30.

The revised baseline adds two focused weeks for native Electrical completion,
then shifts Engine, Route and Authentication two weeks later. Route Story moves
to January rather than depending on uninterrupted holiday capacity. The original
Oct 5–Dec 13 schedule remains historical; it is superseded by this table.

The owner later removed the beta-readiness review from the active schedule.
January 29 now covers Route story only. See the [schedule correction](status/status-2026-11-20.md).

### Historical October execution gates

| Target | Evidence required |
| --- | --- |
| Oct 20 achieved; Oct 23 follow-up open | Both platforms passed hosted checks, signed build, receipt and exact-build internal delivery; owner device/emulator acceptance recorded. Demonstrate a deliberately failing check blocking delivery; review runner compatibility |
| Packaging achieved by Oct 26 | Rust native builds and Expo wrappers delivered on both platforms; iPhone reception confirmed. Event-history additions still require sizing |
| Oct 30 | Physical iPhone simulator-to-native-UI path, denied Bluetooth/stale/recovery behaviour, and phone-local persistence across restart; remaining Android/physical-BMV gaps explicitly recorded |
| Oct 30 | Deliver a native-enabled build through established distribution; verify updating the installed demo. Claim stored-reading retention only after phone storage exists and an update test passes |
| Nov 13 | Review Android native/device evidence independently; do not treat the emulator's install or iPhone pass as Android radio qualification |

The October 16 checkpoint and execution gates are historical. Use the December 19 update above for current planning.

## Delivery approach

**Maritime alignment — agreed October 12:** extend Electrical and Engine with
meaningful local event history, operator response tracking and recurrence views
as their measurement/alert contracts mature. Use these to support earlier recognition
and follow-up of equipment conditions. This is planned work, not demonstrated
incident reduction. Estimate the additions at slice review and explicitly revise
dates if needed. A later marketing project will validate the customer segment and
build claims from product evidence. See [research and requirements](research/maritime-risk-alignment.md).

Each slice connects source → decode/interpret → local persistence → UI, with
permission/error handling and a repeatable demo. Week one establishes the smallest
working path; week two completes behavior, verifies failures and persistence,
and prepares the demo. The deployment workstream begins alongside Electrical
and supports every subsequent slice. Start the next feature slice after the
preceding feature demo works or its remaining gaps have been explicitly recorded
and accepted; track distribution blockers separately.

Existing HTML pages are design references. The product direction remains React
Native on iOS and Android; Windows simulators and Rust CLI tools support development.
Verify the POC on iPhone, Android and Windows, and keep missing platform evidence
visible. Deployment on all three platforms is a POC success condition.

## 1. Electrical

**Status — October 28, 2026:** **Native iPhone simulator reception demonstrated;
full Electrical acceptance remains open.** Rust receiver, Expo native modules,
phone SQLite and shared UI state are implemented. iPhone build 6 received simulator
packets October 26; iPhone 13 readings/counters were reconfirmed October 28.
Android code 7 is internally delivered and initializes in the emulator. Physical
Android testing is deferred until the tablet arrives.

**Completed since October 23:** mobile Rust packaging, Swift/Kotlin/JNI bridge,
foreground btleplug simulator receiver, phone-local SQLite integration, iPhone
radio-to-UI demonstration, Android portable-library-link fix and code-7 delivery.
The implementation views now map current logical groups to source locations.

**Remaining for the October 30 review:** record disconnect/reconnect (next pending
check), stale/recovery, background/resume, denied Bluetooth permission, Bluetooth
toggle and restart-persistence results on iPhone. Check stored data across a native
app update separately. Record Android and real-BMV gaps explicitly. Starter trends,
configured alerts, historical UI native delivery/acceptance and event/response/recurrence scope remain open;
size or explicitly defer them before declaring the slice accepted. Keep Engine's
November 2 start provisional until that review; dates are not changed by this update.

**Acceptance target — not fully achieved:** Windows BMV simulator → phone Bluetooth → BMV decoder → local store →
electrical UI works end to end. House shows volts, signed amps and charge %;
Starter shows auxiliary volts, trend and alert status. Starter amps and SOC are
unavailable, never invented or shown as zero. The selector changes views, not
electrical wiring. Alert checks use configured thresholds and unavailable readings
cannot trigger fabricated alerts.

**Baseline:** BMV decoding, normalization, SQLite persistence and synthetic fixtures
already pass software tests. Simulated BLE reception on iPhone has been demonstrated.
Starter auxiliary-voltage simulation was added and fixture-checked on October 6.
The local desktop/web path from captured simulator packets through the Rust monitor,
SQLite and HTTP to the rendered electrical page was verified on October 6, including
changing SOC, stale hiding and recovery. Native mobile reception/bridge integration is now implemented for the public
simulator, with iPhone reception reconfirmed October 28; Android hardware
qualification and detailed lifecycle/persistence acceptance remain open. No local Mac is available; EAS cloud builds now provide
the signed iOS build path. Apple membership, signing and the first iPhone 13
UI/demo installation are confirmed as of October 16. See the
[mobile workflow](mobile-development-workflow.md).
One BMV-712 permanently monitors the house shunt; its auxiliary input measures
starter voltage. Physical BMV accuracy remains unverified. See the
[physical architecture](orion-physical-architecture.md).

**October 6 checkpoint:** the user confirmed the local Device Interface-to-UI
objective is met. Services were stopped at wrap-up. Resume October 7 with the
verified replay baseline, then begin the native mobile reception/Rust integration
and resolve build prerequisites. See [session handoff](status/status-2026-10-06.md).

**October 8 continuation:** preparing the native boundary. The Rust BMV decoder,
monitor, normalizer and SQLite store can now build with `--no-default-features`,
without desktop Bluetooth/D-Bus or NMEA dependencies. Default desktop behavior
is retained, and NMEA remains separately available. This is a host-tested core
boundary, not a native module or a phone build. The user confirmed no Mac and has
initiated the D‑U‑N‑S process for Apple Developer organization enrollment. Next:
the Expo native module/FFI and target packaging while enrollment progresses.
See [mobile workflow](mobile-development-workflow.md#october-8-continuation--shared-rust-core).

**October 8 handoff:** shared-core preparation and the simulator-to-screen
regression check are complete. Apple/Google organization setup awaits D‑U‑N‑S.
Continue native integration and release-environment preparation in parallel.
See [accomplishments and next steps](status/status-2026-10-08.md).

### Electrical vertical-slice sequence

The slice starts when the boater opens `/elec` and extends through the readings
adapter to Device Interface, its decoder and local persistence. Instrument
reception supplies this path continuously; opening the page reads the latest
stored packet rather than commanding a new BMV measurement. Device Interface
supplies data, and `ElectricalScreen` returns and updates the React Native view.

```mermaid
sequenceDiagram
    actor Boater
    participant Page as UI: ElectricalScreen (/elec)
    participant Client as UI: electrical data client
    participant Bridge as Native Expo module / Rust C ABI
    participant Store as Local data store: SQLite
    participant Monitor as Device Interface: reception / decoder / normalizer
    participant Capture as Data capture: validated writes
    participant Source as BMV or Windows BMV simulator

    Boater->>Page: Connect simulator
    Page->>Client: startReceiver
    Client->>Bridge: start
    Bridge->>Monitor: Start foreground simulator receiver
    Boater->>Page: Open /elec
    Page->>Client: Subscribe to sample and availability state
    Page-->>Boater: Render battery cards with waiting state
    par Receive and persist observations
        loop While instrument monitoring is active
            Source->>Monitor: Encrypted Bluetooth advertisement
            Note over Source,Monitor: iPhone simulator reception confirmed; physical Android pending
            Monitor->>Monitor: Decode BMV fields and normalize units / quality
            Monitor->>Capture: Normalized observations and packet metadata
            Capture->>Store: Atomically save validated packet and observations
            Store-->>Capture: Commit success or storage failure
            Capture-->>Monitor: Persisted ID or failure
        end
    and Read and render the electrical view
        loop While the electrical page is foregrounded
            Client->>Bridge: snapshot every second while app foregrounded
            Bridge->>Store: Read latest complete BMV packet for selected device
            Store-->>Bridge: Nullable measurements and original receipt time
            Bridge-->>Client: Sample with source label, no sample, or error
            Client->>Client: Validate sample and evaluate freshness
            Client-->>Page: Readings and availability / error state
            alt Fresh sample
                Page-->>Boater: House volts / amps / SOC and starter volts
            else No sample, stale sample, or request failure
                Page-->>Boater: Hide unavailable readings and show waiting / retry state
            end
        end
    end
```

**Verified implementation:** captured encrypted packets from the existing Windows
BMV simulator → production Rust monitor/decoder/normalizer → SQLite → local
`serve-ui` HTTP endpoint → UI polling/validation → rendered `/elec`. The browser
test checks changing values, stale hiding and recovery. Simulator readings are
explicitly labelled, and starter amps/SOC are unavailable.

**Native milestone achieved in part:** Windows BMV simulator → iPhone Bluetooth
→ Rust bridge/monitor → phone SQLite → shared Home/Electrical UI is implemented;
owner confirms reception. Denied permissions, Bluetooth unavailable, reconnect,
stale/recovery, background/resume, restart and update retention still require
recorded acceptance. Native API is `start` / `stop` / `snapshot`; desktop HTTP
remains a separate evaluation mode, not the mobile transport.

See [architecture section 5.4.1](../architecture.md#541-user-interface) for component
responsibilities and the sample contract, and [the root README](../README.md#demonstrate-simulator-data-reaching-the-ui)
for the repeatable demonstration and browser test.

## 2. POC distribution and future MVP beta distribution

**December 19, 2026.** The owner verified Google sign-in on Windows 0.1.20
and both mobile 1.0.0 build 17 releases. Distribution uses the standard Windows NSIS installer,
Apple TestFlight and Google Play internal testing. Native Bluetooth lifecycle
and stored-reading retention across updates remain separate acceptance checks.

The shared package/bundle ID is `com.kodekomplete.com.ainavlog`; App Store Connect
ID is `6823786033`. EAS Build/Submit and GitHub Actions now provide both delivery
paths. Expo and store submission credentials were configured privately and successful
hosted submissions demonstrated their use. Preserve signing identities. Future builds
must use unused counters above the verified build 16 on each platform after checking EAS and the relevant store; do not
rerun a successful release simply to inspect status.

### CI/CD completed and remaining acceptance

Completed October 20:

- Shared hosted UI checks: locked dependency installation, typecheck, lint and tests.
- Manual iOS/Android workflows with checks dependencies, serialized release jobs,
  explicit build counters and optional submission.
- Signed builds, sanitized source/build receipts and submission of the exact validated
  build ID to TestFlight and Google Play internal testing.
- Owner-reported iPhone 13 verification and Android emulator update/runtime acceptance.

Remaining:

- Demonstrate intentionally failing checks blocking delivery on an isolated branch.
- Review Ubuntu 26.04 runner compatibility and migration for both delivery paths.
- Verify physical Android independently; emulator acceptance does not qualify Bluetooth.
- Native Electrical is packaged and delivered. Verify permissions, recovery and
  phone-local persistence across restart and update on each supported platform.
- Add mobile Rust-target checks for the implemented native integration. Current hosted
  shared checks cover UI/workflow paths, not Rust formatting/Clippy/mobile compilation.

Workflows use paths relative to this standalone repository (`user-interface/` and
`.github/workflows/`). Release archives remain scoped to the UI. Manual dispatch is
the demonstrated trigger; additional environment reviewer/branch protection is not
claimed as verified. Public-store publication remains a separate decision.

See [October 20 evidence](status/status-2026-10-20.md),
[shared/iOS CI/CD](mobile-ci-cd.md), [Android CI/CD](android-ci-cd.md),
[build/deployment architecture](mobile-build-deployment.md) and
[iOS workflow](ios-testflight.md).

Reading retention across restarts and updates still requires device testing.

**Repeatable release workflow:** validate a concrete change → produce a versioned,
signed artifact → install and smoke-test → distribute to the selected testers →
record build/source version, results and known limitations. Keep build configuration
in the repository and signing credentials in protected tooling. Record build and
installation times so we can measure and reduce release turnaround. Add automation
for repeatable checks/build steps as they are validated. Reuse this workflow during
each feature slice rather than reserving distribution for its end.

**Distribution acceptance criteria (partly achieved; native-data retention open):** reproducible build commands/configuration are documented;
traceable signed artifacts install on the target devices; testers can receive builds;
and a second build updates successfully with local data retained. Target-platform
gaps remain explicit. Completion depends on observed installs/updates, not only a
successful cloud build. Store metadata, privacy declarations and review access are
prepared when required by the selected distribution channel.

**Ongoing:** distribute usable feature increments, test fresh installs and updates,
maintain release notes and known limitations, and verify permissions/lifecycle after
native changes. Qualify the complete beta after slice 6. Upload, review approval and
public publication are distinct states. Actual external builds/uploads/publication
require authorization when the concrete result is ready; this plan does not perform them.

**Store-controlled timing:** Apple's review-status documentation targets 90% of
submissions within 48 hours; Google says reviews can take up to seven days or longer
in exceptional cases. Neither is an approval guarantee.
[Apple review status](https://developer.apple.com/help/app-review/after-submitting-for-review/review-status),
[Google review/publishing](https://support.google.com/googleplay/android-developer/answer/9859654).

**Google account applicability:** this project uses a confirmed organization
account. Personal-account production-access testing requirements are not the
current internal-testing blocker. Recheck applicable Play requirements before
public release rather than imposing an unrelated waiting period on this plan.

**Historical contingency:** account activation was resolved; certificate renewal, native build
changes, processing/review and tester access remain operational risks. Keep those
separate from feature completion. Dec 14–Jan 3 is review/holiday contingency;
final integration/beta-readiness review targets Jan 18–31. Capacity and external
review timelines remain uncertain.

## 3. Engine

**January 2027 prototype.** Retain the verified maintenance workflow, including
manual equipment hours. Live readings, telemetry alerts and automatic engine
hours are outside the release criteria.

### Engine telemetry blocker

**RISK-03 · Deferred beyond January 2027.** We have no confirmed local interface
for aiNavLog to read engine data from PredictWind DataHub Pro. PredictWind's
tracking display alone does not establish that third-party apps can retrieve
the same values. Its documented Wi-Fi feed omits engine PGNs 127488 and 127489.
See [RES-01](#res-01--explore-predictwind-datahub-pro-benefits-for-ainavlog)
for the vendor references.

Keep both simulations paused. To reopen the work, obtain vendor documentation
or a working example that exposes RPM and dynamic readings such as oil pressure.
Confirm the transport, data format and compatibility with the Bluetooth-only
instrument policy before scheduling implementation.

### Future telemetry work after the blocker clears

**Shared operational history:** Electrical and Engine should use the common event,
response and recurrence requirements in the [maritime alignment research](research/maritime-risk-alignment.md#product-requirements).
Electrical introduces the model around agreed voltage conditions; Engine reuses it
after its measurements and thresholds are selected. Track monitoring gaps separately,
distinguish acknowledgement from resolution and verify persistence and repeat events.

**Week 1:** agree the first engine quantities, units, alert meanings and compatible
source/protocol. Build a simulator for the selected measurements and reuse the
electrical slice's reception, storage and UI contracts.

**Week 2:** complete the engine view with latest values, timestamps, missing/stale
states, reconnection and configured alerts. Verify decoding and persisted history
with representative good, missing and fault samples.

**Done:** selected engine measurements update through a complete simulated path and
survive restart. Supported measurements and physical hardware validation gaps are
documented. Real engine compatibility is not inferred from simulator success.

**Dependency:** engine hardware/gateway and measurement set are not selected yet.
Resolve them before committing to a physical demo; beta instrument connectivity
remains Bluetooth-only and Wi-Fi remains shelved.
RISK-03 remains open. The Perkins model supplies a visual reference only.
Confirm installed instruments and available signals before selecting a gateway.
Document which simulated readings can be tested while hardware access is pending.

## 4. Authentication / authorization

**Verified December 19.** [Google sign-in](google-sign-in.md) works on Windows,
iOS and Android. The Android tablet passed after the Google OAuth registration
was corrected to use the Play app signing certificate. The alternate Android
account picker and clearer errors are local changes made after build 17.

**Next — Facebook authentication.** Configure the Meta app and platform
callbacks for Windows, iOS and Android. Add Continue with Facebook to the
welcome screen and Boat profile alongside Google. Keep Continue offline
available. Request only the identity permissions needed to sign in. Keep route
sharing separate. Test success, cancellation, retry and sign-out on each
platform, then repeat the Google sign-in checks.

**December 31 review.** Check session expiry, restart, offline behavior and
switching providers. Records currently remain accessible to anyone using
the installation. Agree how to handle existing boat records and account
ownership before restricting access. Enforce the agreed policy at the data
access boundary and verify existing records survive without cross-account leaks.
Apple sign-in remains outside the owner's prototype success conditions.

**Done:** supported sign-in flows and session state work, permissions are enforced
beyond hiding UI controls, and unauthorized local-record access is rejected.
Provider coverage and outstanding console/review requirements are explicit.

**Dependencies:** provider setup, signing credentials, any trusted authentication
service, and account/boat access rules must be resolved early. This plan does not
introduce cloud boat-data synchronization or assume multi-user sharing is selected.
See [authentication architecture](../architecture.md#47-authentication-with-google-facebook-and-apple).

## 5. Route

**Week 1:** establish the route/track data model, location source and permissions;
implement start/stop recording and local position persistence. Select map rendering
and attribution requirements. Preserve timestamps and distinguish simulated tracks.

**Week 2:** display live and saved tracks, reopen routes, and handle denied location
permission, signal loss, cancellation and app restart without inventing geometry.
Provide an explicit local route/media association for the later story slice.

**Done:** a short route can be recorded, saved, reopened and displayed. Available
offline recording/display behavior is documented; map availability and background
recording are validated or clearly identified as unsupported. No cloud log upload.

## 6. Route story

**Week 1:** select a saved route and local notes/media, compose a story and preview
exactly what will be included. Define the export format and platform handoff.

**Week 2:** implement explicit export/share, cancellation and failure handling,
temporary-file cleanup and missing-route/media behavior. Verify the entire sequence
from recorded route through authorized selection to exported story.

**Done:** a user can preview and export a story built from actual saved content.
No invented track, automatic publishing or claim of successful social publication
based only on a share-sheet handoff. Direct Facebook/Instagram support is validated
per platform; local image export is the fallback when direct handoff is unavailable.

## Reviews and dependencies

### External dependency and risk register

Entries below distinguish resolved initial setup from remaining delivery risks. Priority expresses
potential delivery impact, not a measured probability. Proposed owners are roles
to assign; access, budgets and supplier commitments are not assumed confirmed.

| ID / priority | External dependency | Risk and affected outcome | Mitigation / fallback | Proposed owner / resolution checkpoint |
| --- | --- | --- | --- | --- |
| RISK-01 / High | Apple Developer Program, App Store Connect, signing and TestFlight/App Review. **Initial setup resolved Oct 16; CI delivery verified Oct 20:** TestFlight build 3 owner-verified on iPhone 13; native build 6 reception confirmed Oct 26/28; update-data retention and later review remain open. | Enrollment or account access, signing failures, review rejection or resubmission can delay iPhone installs and distribution. Reviewers may be unable to exercise hardware-dependent screens. | Establish account ownership and signing during Electrical; prove a signed install early. Prepare accurate privacy/permission disclosures and reviewer demo access with clearly labeled simulated data. Reserve review/rework contingency; distinguish internal testing, external beta approval and public publication. | Product owner: accounts/access; developer: signing/submission. Initial install achieved Oct 16; native-build/update review Oct 30; public release review unscheduled. |
| RISK-02 / High | Google Play Console, account verification, app signing, testers and review. **Confirmed Oct 13:** organization developer account created, paid and verified; internal release available Oct 14; emulator install confirmed Oct 16; CI-delivered code 3 update/runtime checks passed Oct 20; Android build 16 owner-verified Dec 18. Radio qualification and production review remain open. | Later native builds, signing compatibility, tester access or store review can delay Android delivery. This is an organization account; do not apply personal-account waiting periods as a current project blocker. | Preserve the accepted upload key and package. Test installed-app updates, complete Android runtime/device evidence and recruit representative beta testers. Review production requirements when public submission is planned. | Product owner: account/tester coordination; developer: artifacts/submission. Internal deployment verified. Schedule radio qualification separately. |
| [RISK-03](#engine-telemetry-blocker) / High for future telemetry only | Engine manufacturer, installed engine/ECU, available sensors and compatible gateway | **DataHub Pro access is unconfirmed. January release unaffected.** Signals may be analog, proprietary or available only through an unconfirmed gateway. Missing public protocol documentation, unsupported measurements, no beta-compatible Bluetooth path, cost or procurement delays can prevent a real engine vertical slice within two weeks. | Identify engine make/model/year, existing instruments, connectors, protocols and required measurements. Verify vendor documentation and a feasible read-only Bluetooth gateway before claiming support. Keep simulation work paused while the gateway interface is unresolved. | Product owner: boat/engine details and access; developer: protocol/gateway feasibility. Agree on simulated scope and source before scheduling telemetry. |
| RISK-04 / High | Victron BMV-712 hardware, firmware, owner setup and boat access | Simulator success may not match actual broadcasts, auxiliary starter voltage or installed shunt measurements. Key provisioning, configuration or unavailable boat access can delay qualification. | Validate the actual model/firmware and advertisement key; configure auxiliary voltage and battery parameters; compare house and starter readings with reference measurements. Keep simulator and live data visibly distinct. Physical qualification remains a release prerequisite, with dates assigned once access is known. | Product owner: hardware/access; developer: interoperability. Access plan Oct 23; physical session target assigned at Oct 30 review; evidence required before beta acceptance. |
| RISK-05 / High | iOS/Android native Bluetooth/location APIs, device permissions and mobile build tooling | Rust bridge/packaging or OS permission/lifecycle restrictions may prevent reliable reception, recording or background behavior despite passing desktop tests. Build service availability or required native tooling may delay installs. | Choose the build/install workflow in Electrical; demonstrate BLE-to-UI on the physical iPhone early and validate Android separately. Test denied permissions, stale data, reconnect and restart. Explicitly limit unsupported background behavior rather than assume parity. | Developer. Review location handling Jan 15, 2027. Bluetooth lifecycle testing remains open. |
| RISK-06 / High | Facebook provider setup and local record access | Meta configuration or review requirements may delay Facebook sign-in. Signing in currently leaves all local records accessible. | Confirm Meta app access, register each platform and test Facebook independently. Preserve verified Google sign-in. Agree on record ownership and offline access before adding restrictions. | Owner provides provider access. Developer validates both flows and record access on Dec 31, 2026. |
| RISK-07 / Medium | Map provider/SDK, location source, map data availability and attribution terms | Rendering, licensing/cost, offline map availability or poor position data can delay the route demo or make saved routes unusable offline. | Select the map/source approach before Route begins; confirm attribution and offline behavior. Persist recorded positions locally and expose gaps. Use a documented local track view if map access is unavailable; never invent geometry. | Developer, with product owner approving costs. Select the location and map approach at kickoff. Review Jan 15, 2027. |
| RISK-08 / Medium | Facebook/Instagram platform handoff and mobile share facilities | Target apps, supported formats or platform restrictions may prevent direct story handoff. A completed handoff does not establish that a story was published. | Verify platform handoff on target devices; retain previewed local image export as fallback. Report cancellation/failure accurately and require explicit user sharing. | Developer. Review platform sharing and local export Jan 29, 2027. |
| RISK-09 / Medium | External beta testers, physical devices, vendor support and holiday availability | Lack of representative devices/testers or reduced December availability can leave defects undetected and consume review/rework time. | Recruit testers early, schedule boat/device sessions and confirm December availability. Keep platform/hardware evidence explicit; revise dates or scope if prerequisites are missing. | Product owner: coordination; developer: test evidence. Confirm access before booking hardware tests. Beta readiness remains unscheduled. |

Apple/Google processing and review references are in slice 2 above. Other entries describe project uncertainties to
validate, not claims that a particular vendor restriction or compatibility problem
already exists. Recheck external requirements before submission.

At each checkpoint, assign an owner, update status and evidence, and record any
scope/date change. An unresolved high-priority dependency must not be reported as
completed merely because its simulated path works. Escalate engine-interface
uncertainty at the Electrical review so it cannot remain hidden until the Engine demo.

At each demo, record what works, evidence from the target platform, unresolved
limitations and next-slice readiness. Preserve simulator fixtures as regression
inputs and run checks appropriate to each change.

The first iPhone build/install dependency is resolved. Remaining Electrical
work centers on native lifecycle/persistence acceptance and physical Android/real-BMV
qualification. Engine source selection, maps/location behavior and identity
provider setup are the next uncertainties. Resolve these ahead of their slices;
if they exceed a window, explicitly adjust scope or dates at review.

Post-slice beta work includes physical BMV/engine validation, iOS/Android lifecycle
and background behavior, local data protection/retention, accessibility, installation
and distribution verification, and a release acceptance pass. The Jan 18–31 review window is provisional;
size the remaining work at each slice gate and confirm public-release timing separately.

### October 28 — Historical Usage implementation

Approved battery-history mockup implemented: House/Starter, range/date controls,
charts with gaps, extrema and recorded-point inspection. Rust SQLite range queries,
C ABI, Swift/Kotlin/JNI history APIs and desktop HTTP history endpoint are in source.
Queries work independently of receiver sessions and retain original packet values.
Maintenance remains a placeholder. New native builds and phone runtime acceptance
are required; no release job has been started for this change.

### October 28 — capture and storage responsibility split

SAD §5.2 and ADR-0002 now define separate physical packages: Device Interface
(Bluetooth/decoding/state), Data capture (validation/write coordination), Local
data store (SQLite/queries), shared data contracts and native application
integration. The electrical write path now uses an injected capture sink; history
reads call storage directly. Database contents/schema/ABI names are preserved.
Build staging includes all sibling crates; CLI supervision/HTTP/replay now live in
`native-integration` with the desktop feature. Native replacement builds and phone
regression remain open; no release job is started by this refactor.

### October 28 — iPhone build 7 delivered; Android deferred

Version 1.0.0/build 7 finished in EAS and its exact TestFlight submission finished
without errors for app 6823786033. The signed IPA identity/build/Bluetooth
declaration were independently verified. This delivers Historical Usage and the
new Device Interface → Data capture → Local data store boundaries. Source/staging,
Rust device/simulator builds and Xcode archive succeeded. Install/update and
physical iPhone runtime/history/persistence acceptance remain open. Android was
explicitly deferred; no new Android job was started. See the
[October 28 release evidence](status/status-2026-10-28.md).

Apple processing for iPhone build 7 is confirmed `VALID` / `IN_BETA_TESTING`; the update is ready for internal testers. Next acceptance is on the existing iPhone installation.

### October 28 — Historical Usage zoom (local source after build 7)

Added pinch halving/doubling, one-hour +/- steps (five-minute fine steps below
one hour), a five-minute minimum, horizontal panning, accessible pan controls and
Reset zoom. Visible intervals query the existing SQLite history API again for
finer packet detail. No storage/ABI change or new dependency is introduced.
Build 7 remains the delivered baseline; zoom requires a later app delivery and
physical iPhone gesture acceptance. Android delivery remains deferred.

### October 28 — end-of-day handoff

iPhone version 1.0.0/build 8, including history zoom, was launched in EAS with
automatic TestFlight submission. The owner now monitors package progress to
conserve Codex usage; no completion status is inferred and no duplicate build is
needed. Future release work ends after launch and delivery of progress links.
The owner reported successful simulator testing after a five-minute BMV broadcast;
the installed build and detailed zoom/restart/update-retention results were not
specified. Those acceptance details remain open. Android stays deferred.
Resume October 29 from the [end-of-day handoff](status/status-2026-10-28.md#end-of-day-handoff--resume-thursday-october-29-2026).

## Fire Safety feature — added October 30, 2026

Owner requested a standalone Fire Safety widget on the home page, initially
showing the supplied top-down boat layout. Initial scope is the home-page preview;
extinguisher placement, condition management and a detailed screen are future work.
Unknown condition must remain explicitly unrecorded, never inferred healthy.
The owner requested an illustrative Home preview with arbitrary numbered circles:
green = good/healthy, red = expired, orange = nearing end of life. All current
marker locations and conditions are labeled sample data; they are not saved
equipment records or verified readiness. Dark outlines and a numbered text legend
make the example understandable without relying only on color.

Planned capability:

- Associate a boat layout with the vessel and place identifiable extinguishers
  on it, with a readable list alternative for accessibility and small screens.
- Record extinguisher type/rating, location, equipment identity, inspection findings,
  service/replacement dates and evidence. Define condition states from recorded
  checks, including unknown and attention needed; distinguish due dates from
  observed condition. Do not imply sensor-monitored health without a real source.
- Reuse the shared maintenance model for inspections, repairs/replacements,
  receipts and reminders, alongside Engine and Electrical.
- Apply equipment-specific manufacturer and jurisdiction requirements from the
  [maintenance research](research/pleasure-vessel-maintenance.md); no generic
  logbook or inspection interval is represented as universally mandatory.

Acceptance for the later feature: a user can locate each extinguisher on the
layout or accessible list, inspect its recorded condition and latest check, and
save/reopen a maintenance entry. Placement and status persist across restart.
Implementation dates and release scope remain to be scheduled. The current
home-page widget does not establish regulatory compliance or verified readiness.

## Research backlog

### WEB-01 — Hosted browser access and shared records (deferred)

**Added:** October 30, 2026. **Status:** backlog; owner deferred implementation
to continue maintenance. Users should eventually access aiNavLog online without
installing the iPhone/Android app. The current local browser preview is not a
deployed hosted service.

Scope to assess and plan: hosted responsive web UI, authenticated backend APIs,
account/vessel ownership and authorization, server-side structured storage and
media, backup/export/deletion, and secure synchronization with device-local
SQLite. Define offline behavior, conflict resolution and cross-device access.
Keep instrument acquisition separate; browser delivery does not supply the
existing native BLE receiver. Assess supported web data sources explicitly.

Acceptance target: an authorized user can sign in from an ordinary browser with
no app installed and access their saved maintenance/history records; unauthorized
users cannot access them. Mobile/web synchronization must preserve records across
offline edits and reconnection. Hosting, cloud vendor, costs, delivery dates and
beta inclusion remain undecided. SQLite remains the confirmed mobile local store.

### October 30 — shared Engine/Electrical maintenance research

Owner selected private pleasure use in Canada and the US, including insurance
considerations. The [maintenance research baseline](research/pleasure-vessel-maintenance.md)
separates legal obligations, manufacturer/warranty practice and policy-specific
insurance evidence. Proposed direction: one equipment-based service history and
task model, shared by Engine/Electrical, with optional hours, receipts and survey
references. Initial fields/mockup and implementation scope remain to be settled;
no maintenance runtime/schema change is made by the research.

### RES-01 — Explore PredictWind DataHub Pro benefits for aiNavLog

**December 18, 2026 — blocked for engine telemetry.** PredictWind lists
[engine readings in tracking](https://help.predictwind.com/en/articles/13035161-gps-tracking-overview).
Its [local conversion list](https://help.predictwind.com/en/articles/12824247-datahub-pro-list-of-nmea2000-data-broadcast-as-nmea0183-over-wi-fi-and-a-lan-connection)
omits PGNs 127488 and 127489. Third-party access remains unconfirmed.

Before resuming either simulation, obtain a documented or demonstrated local
interface that exposes engine RPM and dynamic readings such as oil pressure,
including the transport and message format. Check compatibility with the
Bluetooth-only plan. The [offline simulator](../simulation/engine/README.md)
uses in-memory data and cannot verify this connection.

Explore whether [PredictWind DataHub Pro](https://www.predictwind.com/datahub/pro)
can act as an additional onboard data source or connectivity gateway for aiNavLog.
The vendor page describes instrument/N2K streaming over Wi-Fi, GPS/AIS/N2K over
Wi-Fi, data logging, battery status and remote network access (reviewed October 28).
These advertised capabilities motivate investigation; they do not establish a
supported third-party API, compatible wire format or access to every sensor field.

Research questions:

- What documented local interfaces, protocols, transports and data exports can
  aiNavLog use? Verify available electrical, GPS, wind, depth and AIS fields,
  timestamps, units, update rates and source identities. Distinguish local access
  from vendor-cloud access and confirm third-party integration/licensing terms.
- Could one gateway reduce the need for individual device adapters and supply
  route/logbook context alongside battery history? Compare this with direct BLE
  and other NMEA gateway options, including duplicate-source handling and gaps.
- How would an adapter fit Device Interface → Data capture → SQLite, with UI
  history reads continuing through Local data store? Evaluate iOS/Android local
  network permissions, reconnect behavior and operation without internet.
- Which benefits require hardware, subscriptions or internet? Assess ownership
  and export of records, authentication, privacy, bandwidth, power use and whether
  PredictWind data-control modes allow aiNavLog traffic. Do not assume remote
  access or partner-only services are available to third-party apps.

**Deliverable:** a short evidence-linked feasibility assessment and architecture
sketch, separating confirmed interfaces from open questions, with a recommendation
to prototype, defer or decline. If feasible, define a small read-only proof of
concept for one electrical reading and one position reading through SQLite to
the UI. Hardware purchase, subscriptions and implementation require a subsequent
decision.


## October 30 — shared maintenance implemented in source

One shared Engine/Electrical maintenance component now records completed work,
creates equipment and displays/filter service history. Both-system equipment
(e.g. alternator/generator) is stored once and visible from both sections. Optional
manual hours, parts, provider, exact cost/currency, invoice/survey reference, notes
and next-service thresholds persist through a new native maintenance command and
schema-2 SQLite migration. Existing battery observations are retained. Manual
service entry is independent of the receiver and instrument capture pipeline.

Verified: storage migration/reopen and validation, idempotent save retries, native
C ABI, Rust desktop/mobile-feature clippy, UI typecheck/lint/unit checks and real
SQLite/service/browser workflows. See the [implementation](maintenance-implementation.md)
and [preview](images/maintenance-implemented.png). Native mobile compilation and
physical acceptance need a new binary; no maintenance release is launched. Android
delivery remains deferred, and future release monitoring remains owner-managed.

Still open: attachments, correction/deletion history, export/backup, automatic
reminders/live engine hours, multi-vessel ownership and physical restart/update
acceptance. Next thresholds are stored values, not scheduled notifications. Fire
Safety continues to use explicitly labeled sample markers, without actual extinguisher
records or condition measurement.

## October 30 — Windows local-test executable

Implemented a native Windows x64 executable for quicker shared UI/Rust/SQLite
maintenance iteration without EAS/TestFlight. It embeds the UI and command service,
uses a dedicated Edge app window, and stores records separately in Windows
application data. No Expo, Node or WSL is required at runtime; Edge is required.
No Bluetooth integration, cloud sync or public Windows distribution is claimed.

The actual EXE passed Windows save/retry/restart persistence and session-token
checks. Embedded UI integration, offline asset routing and host/UI checks pass.
The app window was launched for owner inspection. See
[build/run instructions](../desktop-app/README.md) and the
[October 30 handoff](status/status-2026-10-30.md#windows-executable-for-local-feature-testing).
This is a development/test harness, with unsigned artifacts under ignored builds;
mobile-specific permissions, lifecycle and bindings still need phone acceptance.
WEB-01 hosted access stays in the backlog. Android delivery remains deferred.


## October 30 — separate Electrical and Engine maintenance logs

Owner requested separate user-facing logs accessible from their respective Home
widgets, while retaining common implementation. Removed cross-system tabs and
scoped equipment selection/history to each named screen. New records carry
Electrical/Engine ownership independently of shared equipment classification;
backend validation rejects incompatible assignments. Existing records are
preserved, with ambiguous earlier shared records under a labeled disclosure.
No schema/table change or separate database is introduced.

Rebuilding Windows local-test version 0.1.1 for the owner to install/run manually.
Do not automatically launch it or alter McAfee exclusions. Mobile release and
physical acceptance remain separate; Android delivery remains deferred.

Windows 0.1.1 rebuild completed and checksum-verified package copied to
`C:\Users\amanl\Downloads\aiNavLog-Windows-x64-0.1.1.zip`. The owner runs it
manually. Separate-log/legacy preservation browser and core checks pass; no
McAfee change or new mobile release was made.

## VOICE-01 — Voice-activated app commands (backlog)

Added October 30, 2026 at the owner's request. Remind the owner at the beginning
of the next session to explore voice commands across aiNavLog. “Record completed
work” and “Add equipment” are examples, not an exhaustive list or a restriction
to maintenance. Define supported commands with the owner before implementation.
Scope command navigation, speech recognition availability/offline behavior,
microphone permissions and accessible feedback across Windows/iOS/Android. Reuse
existing maintenance actions and validation; define explicit review/confirmation
before any voice-initiated save. No speech library, implementation or release
commitment has been selected. This is a next-session reminder, not a scheduled
notification.

## October 30 — iPhone build 9 launched

Launched iOS 1.0.0/build 9 with the current maintenance/Fire Safety changes and
existing history zoom. [EAS build](https://expo.dev/accounts/kode-komplete-software-services-ltd/projects/ainavlog-mobile/builds/d86c1411-9904-449f-8114-e3a1a73cc961)
and [automatic TestFlight submission](https://expo.dev/accounts/kode-komplete-software-services-ltd/projects/ainavlog-mobile/submissions/581d30e5-c79d-4126-aa17-1fbe58df078b)
were accepted; owner monitors completion. Preflight archive/source and UI/native
host checks pass. Phone acceptance remains pending; Android delivery stays deferred.
Next-session voice-command reminder remains in the handoff.
