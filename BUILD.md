# MotionMint verification

- Four mathematical tests pass (T-pose, independent arm mapping, low visibility rejection, clip interpolation and schema).
- Production Next.js export and TypeScript build pass.
- Chromium ran actual MediaPipe CPU/WASM inference on the included video: 75/75 frames, 4.93 s. A regression assertion checks a visibly changing upper-arm rotation.
- Browser validation checked timeline scrubbing, playback, JSON download, GLB header, six actual animation rotation channels, and 390px mobile layout.
- Re-imported the exported GLB with Three.js GLTFLoader and AnimationMixer; left upper arm changed by 1.10 radians between 0.20 s and 3.65 s. The 7.5-second motion demo is made from 75 synchronized timeline captures.
- Chromium fake-device webcam test used the sample as a video device, captured 36/36 valid frames over 4.94 seconds, and verified camera tracks stopped. A physical webcam still needs a manual check.
- Loaded VRM Consortium's example avatar from a local test file; the third-party model is not bundled.
- Launch screenshots show the actual sample tracker and original robot. Input footage is a credited CDC clip, not a personal webcam recording.

The browser GLB output and JSON example in release/ were downloaded from the actual application. No cloud API is required.
