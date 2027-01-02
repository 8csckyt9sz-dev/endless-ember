import XCTest
import UIKit

final class GeometryCoreUITests: XCTestCase {
    private func diagnostic(_ app: XCUIApplication, _ phase: String) {
        let label = app.staticTexts["geometry-diagnostic"]
        print("GEOMETRY TEST \(phase): \(label.exists ? label.label : "no diagnostic label")")
        if phase.contains("failure") {
            print(app.debugDescription)
            // A small image of the development game only, kept in this test result.
            let attachment = XCTAttachment(screenshot: app.screenshot())
            attachment.name = phase
            attachment.lifetime = .keepAlways
            add(attachment)
        }
    }

    func testPlayPauseAndRestore() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = ["-geometry-ui-test"]
        app.launch()
        let start = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "防衛開始")).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 30))
        diagnostic(app, "title")
        let modules = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "装備")).firstMatch
        XCTAssertTrue(modules.waitForExistence(timeout: 10), "Equipment workshop must be visible")
        modules.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let close = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "戻る")).firstMatch
        let workshopOpened = close.waitForExistence(timeout: 10)
        diagnostic(app, workshopOpened ? "module workshop opened" : "module workshop failure")
        XCTAssertTrue(workshopOpened)
        close.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(start.waitForExistence(timeout: 10))
        let pause = app.buttons["一時停止"]
        start.tap()
        if !pause.waitForExistence(timeout: 4) && start.exists {
            // A coordinate-based tap reproduces a thumb press if WebKit accessibility
            // reported a button but its synthesized accessibility action did not fire.
            diagnostic(app, "start first tap failure")
            print("GEOMETRY test title frame \(start.frame) hittable \(start.isHittable)")
            start.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }
        let started = pause.waitForExistence(timeout: 12)
        diagnostic(app, started ? "started" : "start failure")
        XCTAssertTrue(started, "The actual start control must enter battle")
        pause.tap()
        let resume = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "戦闘を再開")).firstMatch
        let paused = resume.waitForExistence(timeout: 10)
        diagnostic(app, paused ? "paused" : "pause failure")
        XCTAssertTrue(paused)
        app.terminate()
        app.launch()
        let restore = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "戦闘再開")).firstMatch
        let restoredTitle = restore.waitForExistence(timeout: 30)
        diagnostic(app, restoredTitle ? "restore title" : "restore title failure")
        XCTAssertTrue(restoredTitle)
        restore.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let restored = resume.waitForExistence(timeout: 12)
        diagnostic(app, restored ? "restored pause" : "restore failure")
        XCTAssertTrue(restored, "Actual touch must restore battle")
        resume.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(pause.waitForExistence(timeout: 10))
        pause.tap()
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
        diagnostic(app, "restored and paused")
    }
}
