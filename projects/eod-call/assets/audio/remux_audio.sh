#!/bin/sh
# Replace a Remotion render's audio with the mix, encoded by ffmpeg's AAC (writes an edit list that trims encoder delay,
# so audio starts exactly at frame 0). Video stream is copied untouched.  Usage: remux_audio.sh in.mp4 mix.wav out.mp4
ffmpeg -y -loglevel error -i "$1" -i "$2" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$3"
