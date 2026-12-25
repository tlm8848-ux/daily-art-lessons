import XCTest

// Walks through the real app the way a person would. Each screen is kept as a picture in the test results.
final class AppUITests: XCTestCase {
    let app = XCUIApplication()
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    var web: XCUIElement { app.webViews.firstMatch }

    override func setUp() { continueAfterFailure = false }

    func snap(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name; shot.lifetime = .keepAlways; add(shot)
    }
    // a picture of the screen and a list of everything on it, for working out what went wrong
    func missing(_ what: String) {
        snap("missing " + what)
        let list = XCTAttachment(string: app.debugDescription); list.name = "on screen"; list.lifetime = .keepAlways; add(list)
    }
    func find(_ label: String, wait: TimeInterval = 90) -> XCUIElement {
        let match = web.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
        if !match.waitForExistence(timeout: wait) { missing(label); XCTFail("Can't find \(label)") }
        return match
    }
    func says(_ text: String, wait: TimeInterval = 90) {
        let match = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        if !match.waitForExistence(timeout: wait) { missing(text); XCTFail("The screen never says \(text)") }
    }
    func tap(_ label: String) { find(label).tap() }
    // on a slow Mac a tap can land before the page is ready for it, so this taps again if nothing came of it
    func tap(_ label: String, toSee next: String) {
        for _ in 1...3 {
            tap(label)
            if web.descendants(matching: .any).matching(NSPredicate(format: "label == %@", next)).firstMatch.waitForExistence(timeout: 20) { return }
        }
        missing(next); XCTFail("Tapping \(label) never showed \(next)")
    }

    func test1Reminder() throws {
        app.launch(); says("New here?"); sleep(2); snap("01 Today")
        tap("Remind me every day", toSee: "No thanks"); sleep(1); snap("02 Reminder")
        // five minutes from now, so a slow simulator still gets there in time, on the time wheels
        let hours = web.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Remind me at'"))
        let hour = hours.element(boundBy: 1).waitForExistence(timeout: 20) ? hours.element(boundBy: 1) : hours.firstMatch // the words, then the time itself
        hour.tap(); sleep(1); snap("03 Time")
        let soon = Date().addingTimeInterval(300), c = Calendar.current.dateComponents([.hour, .minute], from: soon)
        let wheels = app.pickerWheels; XCTAssertTrue(wheels.firstMatch.waitForExistence(timeout: 20))
        wheels.element(boundBy: 0).adjust(toPickerWheelValue: String((c.hour! + 11) % 12 + 1))
        wheels.element(boundBy: 1).adjust(toPickerWheelValue: String(format: "%02d", c.minute!))
        if wheels.count > 2 { wheels.element(boundBy: 2).adjust(toPickerWheelValue: c.hour! < 12 ? "AM" : "PM") }
        snap("04 Time set")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap(); sleep(1)
        tap("Remind me")
        let allow = springboard.buttons["Allow"]; XCTAssertTrue(allow.waitForExistence(timeout: 90)); snap("05 Asking"); allow.tap()
        says("remind you at"); snap("06 Reminder set")
        XCUIDevice.shared.press(.home)
        let note = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Today: '")).firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 330), "The reminder never came"); snap("07 Reminder arrives"); note.tap()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 10)); says("New here?"); snap("08 Opened from the reminder")
    }

    func test2LessonAndPhoto() throws {
        app.launch(); tap("Start today's lesson", toSee: "How it happened"); sleep(2); snap("10 History")
        tap("Make one"); tap("Make it"); _ = find("Go to step 1"); sleep(1); snap("11 Warm-up"); tap("Go to step 1")
        for n in 2...6 { _ = find("Go to step \(n)"); sleep(4); snap("12 Step \(n - 1)"); tap("Go to step \(n)") }
        tap("I'm finished"); _ = find("Hang it up"); snap("13 Finish")
        tap("Take a photo")
        let no = springboard.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Don'")).firstMatch
        XCTAssertTrue(no.waitForExistence(timeout: 90)); snap("14 Camera asks"); no.tap()
        let ok = app.alerts.buttons["OK"]; XCTAssertTrue(ok.waitForExistence(timeout: 90)); snap("15 Camera refused"); ok.tap()
        says("isn't allowed to use the camera")
        tap("Choose a photo"); sleep(4); snap("16 Photo library")
        let first = app.images.matching(NSPredicate(format: "label BEGINSWITH 'Photo'")).firstMatch
        XCTAssertTrue(first.waitForExistence(timeout: 180)); sleep(3)
        // iOS draws the photo library outside the app and says its pictures can't be tapped, so this taps the spot instead
        first.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(4); snap("16 Photo chosen")
        if first.exists { first.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        _ = find("Your piece"); sleep(1); snap("17 Photo added")
        tap("Put it in my sketchbook"); sleep(4)
        let later = web.buttons["No thanks"]; if later.exists { later.tap() } // asks about reminders when none is set yet
        says("Your first page is filled"); sleep(1); snap("18 Sketchbook")
    }

    // the simulator has no camera, so this goes as far as iOS handing over: allowed, then a plain message
    func test3CameraAllowed() throws {
        app.resetAuthorizationStatus(for: .camera); app.launch(); tap("Sketchbook"); sleep(1); openFirstPage(); tap("New photo")
        let yes = springboard.buttons["Allow"]; XCTAssertTrue(yes.waitForExistence(timeout: 90)); yes.tap()
        says("have a camera"); snap("19 No camera in the simulator")
    }

    func openFirstPage() {
        let page = web.buttons.matching(NSPredicate(format: "label CONTAINS 'December' OR label CONTAINS 'January'")).firstMatch
        XCTAssertTrue(page.waitForExistence(timeout: 90)); page.tap()
    }

    func test4StillThereAfterRestart() throws {
        app.launch(); says("You made this one"); snap("20 Today, made"); tap("Open my sketchbook"); sleep(1); openFirstPage(); _ = find("New photo"); snap("21 Photo kept")
    }

    func test5OtherPages() throws {
        app.launch(); tap("Sketchbook"); sleep(1); tap("Settings"); sleep(1); app.swipeUp(); sleep(1); snap("30 Settings")
        XCTAssertFalse(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'subscription'")).firstMatch.exists)
        tap("All lessons"); sleep(1); snap("31 All lessons")
        XCTAssertFalse(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'subscription'")).firstMatch.exists)
        tap("Today"); sleep(1); app.swipeUp(); tap("Privacy"); sleep(5); snap("32 Privacy")
        app.terminate(); app.launch(); tap("Sign up"); _ = find("Create an account"); sleep(1); snap("33 Sign up")
    }
}
