# Portfolio fields
Title: MotionMint
Slug: motionmint
Series: 3D LAB
Number: unassigned; confirm the next number with the owner.
Category: Spatial experiments
Repo: https://github.com/aiconceptlab/motionmint
Cover: https://raw.githubusercontent.com/aiconceptlab/motionmint/main/release/carousel/01-cover.png
Alt: Actual MotionMint preview showing a tracked human pose and the original robot raising its arms.
Gallery: all five release/carousel PNGs in order.

## Introduction
Turn short body movement into a reusable 3D animation using browser-based MediaPipe pose tracking.

## Overview
MotionMint extracts body landmarks from a webcam or local clip, calculates six upper-body rotation tracks, and transfers them to an articulated robot or uploaded VRM avatar. A five-second example can be replayed and inspected.

## Workflow
1. Open https://aiconceptlab.github.io/motionmint/ and extract a sample take, upload a clip, or enable webcam capture.
2. Review landmarks and orbit the 3D character.
3. Scrub or play the animation.
4. Export named quaternion keyframes or the original animated GLB.

## Scope
Upper body only; no fingers, face, full-body locomotion or high-accuracy depth. Webcam requires HTTPS and permissions. GLB export uses original MINT-01; uploaded VRM is preview-only. Sample clip is public-domain U.S. federal government CDC footage.

Stack: MediaPipe Pose, Three.js, VRM, Next.js, TypeScript.
