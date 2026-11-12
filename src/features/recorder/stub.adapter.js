// A recorder that never opens the microphone and never writes audio. The
// end-to-end tests run with it (RECORDER_BACKEND=stub, also the default in
// a headless run), so they cannot record or play anything.
const { EventEmitter } = require("events");

const SAMPLE_DEVICES = [{ label: "Sample Microphone", deviceId: "sample-microphone" }];

class StubRecorder extends EventEmitter {
  devicePollIntervalMs = null;

  #recording = null;

  get isRecording() {
    return this.#recording !== null;
  }

  refreshDevices() {
    this.emit("devices", SAMPLE_DEVICES);
    return Promise.resolve(SAMPLE_DEVICES);
  }

  start({ outputPath }) {
    this.#recording = { outputPath };
    this.emit("change", true);
    return Promise.resolve();
  }

  stop() {
    if (!this.#recording) {
      return;
    }

    const { outputPath } = this.#recording;
    this.#recording = null;
    this.emit("change", false);
    this.emit("finished", { outputPath });
  }
}

module.exports = {
  StubRecorder,
};
