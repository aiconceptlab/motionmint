"""Create a 4:5 video from exact source/character frames captured in the editor."""
from pathlib import Path
import subprocess
import imageio_ffmpeg

root = Path(__file__).resolve().parents[1]
release = root / "release"
frames = root / "test-results" / "frames" / "%03d.png"
filters = (
    "[1:v]split=2[a][b];"
    "[a]crop=280:320:135:32,scale=455:522[a1];"
    "[b]crop=280:320:680:25,scale=455:522[b1];"
    "[0:v][a1]overlay=65:525:shortest=1[base];"
    "[base][b1]overlay=558:525:shortest=1,setsar=1,fps=30,format=yuv420p[main];"
    "[2:v]scale=1080:1350,setsar=1,fps=30,trim=duration=2.5,setpts=PTS-STARTPTS,format=yuv420p[end];"
    "[main][end]concat=n=2:v=1:a=0[out]"
)
subprocess.run([
 imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
 "-loop", "1", "-framerate", "15", "-i", str(release / "carousel/01-cover.png"),
 "-framerate", "15", "-i", str(frames),
 "-loop", "1", "-framerate", "30", "-i", str(release / "carousel/05-code.png"),
 "-filter_complex", filters, "-map", "[out]", "-t", "7.5", "-c:v", "libx264",
 "-crf", "19", "-preset", "fast", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
 str(release / "motionmint-demo.mp4")
], check=True)
