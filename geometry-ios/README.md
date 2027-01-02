# KuboLab / Geometry Core — iOS release candidate (not released)

An offline, fully interactive geometric defense game. The iOS app packages the original game implementation rather than loading a remote website. Native features include atomic local save + previous checkpoint, haptics, native share sheet for save transfer, lifecycle pause and recovery. No third-party analytics, advertising or network requests.

## Build
Open `GeometryCore.xcodeproj` in Xcode 26 or later. The scheme GeometryCore builds the app and GeometryCoreUITests verifies the start/pause/terminate/reopen/resume sequence on an iPhone simulator. Bundle ID `jp.kubolab.geometrycore` is provisional until its availability is confirmed. Use an Apple developer signing team only for device distribution; no account, keys or billing information is in this project.

This is a development branch, not the live browser version, not a signed IPA, and not an App Store release. Apple Developer Program enrollment, device TestFlight/regression testing, store review, icon and screenshots from native simulator/device, privacy/support links and seller metadata are required before distribution.
