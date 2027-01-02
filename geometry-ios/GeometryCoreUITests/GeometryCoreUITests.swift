import XCTest

final class GeometryCoreUITests: XCTestCase {
    func testPlayPauseAndRestore() throws {
        let app = XCUIApplication()
        app.launch()
        let start = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "防衛開始")).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 20))
        start.tap()
        let pause = app.buttons["一時停止"]
        XCTAssertTrue(pause.waitForExistence(timeout: 10))
        pause.tap()
        let resume = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "戦闘を再開")).firstMatch
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
        app.terminate()
        app.launch()
        let restore = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "戦闘再開")).firstMatch
        XCTAssertTrue(restore.waitForExistence(timeout: 20))
        restore.tap()
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
        resume.tap()
        XCTAssertTrue(pause.waitForExistence(timeout: 10))
        pause.tap()
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
    }
}
