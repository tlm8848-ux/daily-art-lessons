import Capacitor
import PhotosUI

// Apple's own photo picker. It runs outside the app, so Daybrush only ever sees the one picture someone picks and never has to ask for their library.
@objc(PhotoPicker)
class PhotoPicker: CAPPlugin, CAPBridgedPlugin, PHPickerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
    let identifier = "PhotoPicker"
    let jsName = "PhotoPicker"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise)]
    private var waiting: CAPPluginCall?

    @objc func pick(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.waiting == nil else { return call.reject("The picker is already open", "busy") }
            self.waiting = call
            var setup = PHPickerConfiguration()
            setup.filter = .images
            setup.selectionLimit = 1
            let picker = PHPickerViewController(configuration: setup)
            picker.delegate = self
            picker.presentationController?.delegate = self
            self.bridge?.viewController?.present(picker, animated: true)
        }
    }

    // swiped away
    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish(nil) }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let item = results.first?.itemProvider else { return finish(nil) }
        guard item.canLoadObject(ofClass: UIImage.self) else { return fail() }
        item.loadObject(ofClass: UIImage.self) { object, _ in
            guard let image = object as? UIImage, let data = PhotoPicker.jpeg(image) else { return self.fail() }
            self.finish("data:image/jpeg;base64," + data.base64EncodedString())
        }
    }

    // turned the right way up, and no larger than the sketchbook needs
    private static func jpeg(_ image: UIImage) -> Data? {
        let scale = min(1, 1600 / max(image.size.width, image.size.height))
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.9) { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }
    }

    private func finish(_ photo: String?) {
        DispatchQueue.main.async {
            self.waiting?.resolve(photo.map { ["photo": $0] } ?? [:])
            self.waiting = nil
        }
    }

    private func fail() {
        DispatchQueue.main.async {
            self.waiting?.reject("The picture could not be read")
            self.waiting = nil
        }
    }
}

class DaybrushViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(PhotoPicker()) }
}
