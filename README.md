# MotionMint

AI Concept Lab · 3D motion capture experiment

**[Try the browser demo](https://aiconceptlab.github.io/motionmint/)**

Capture five seconds of movement, analyze the upper-body pose with MediaPipe, transfer it to a 3D character and export a reusable animation.

## Get started

Node.js 22+ (24 recommended). No API key, account or server-side camera processing.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3188. Select the included sample and click **Extract 5-second take**, or upload a local video. For live capture choose Webcam, grant camera permission, frame your shoulders, elbows, wrists and hips, and capture five seconds. The browser camera is stopped when capture finishes or is cancelled. Raw webcam video is not saved.

Scrub or play the resulting animation. Load your own VRM humanoid for preview (use only a model you have permission to use). The built-in MINT-01 is an original articulated robot; export GLB includes that asset, not the uploaded VRM. JSON contains named local-space rotations suitable for adapting to another rig. The uploaded VRM remains local.

## Outputs

- motionmint-take.json — version 1, duration, tracked frame count, timestamps in seconds, and six normalized quaternions per keyframe (x, y, z, w).
- motionmint-animated.glb — original articulated robot mesh hierarchy plus a glTF AnimationClip with six rotation channels. Import it in Blender or another glTF-compatible tool and play the animation. This is a node/bone animation on rigid robot pieces, not a weighted organic mesh skin.
- See `release/sample-animation.glb` and `release/sample-take.json` for actual exports from the bundled clip.

## Checks and deployment
```sh
npm test
npm run build
npx playwright install chromium
```
Serve out/ locally with `python -m http.server 3188 --bind 127.0.0.1 --directory out` then run `node scripts/browser-check.mjs`. For GitHub Pages build with MOTIONMINT_BASE_PATH=/motionmint; static assets and SDK WASM are copied by the build scripts.

## Scope

Solver derives torso and head orientation and shoulder-to-elbow / elbow-to-wrist rotations from MediaPipe world landmarks. It smooths valid rotations with quaternion interpolation. One person facing the camera, good lighting, arms visible. Approximate upper-body movement only; legs remain stationary. No full-body locomotion, fingers, face expressions, twist estimation or foot contact. Virtual and actual physical devices have different performance; lighting, occlusion and body orientation affect quality. Browser inference and local GLB export do not transmit the clip.

## Attribution
The bundled five-second public-domain U.S. federal government excerpt is from CDC's *Muscle Strengthening at Home — Overhead Press*, trimmed to seconds 8–13 and muted, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Muscle_Strengthening_at_Home_-_Overhead_Press.webm). Used solely to demonstrate pose tracking, without implying endorsement.

MediaPipe Pose Landmarker Lite model from [Google](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task), [model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf) (Apache 2.0). SDK license/notice copied with WASM assets. See public/models/README.md. Application and original robot are MIT.
